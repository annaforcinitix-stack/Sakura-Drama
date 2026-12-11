import { useCallback, useEffect, useRef, useState } from "react";
import type { Ref } from "react";
import type { CastMember, Drama } from "./App";
import { broadcastStatuses, catalogDefaults, catalogSections, genres, initialCountries, platforms, quickCountries } from "./catalogData";
import type { CatalogFilters, CatalogOption, CatalogPage, CatalogTitle, createCatalogApi } from "./catalogData";
import { SakuraIcon } from "./SakuraHome";
import "./DramaCatalog.css";

const seasons = [
  { value: "winter", label: "Inverno (gen–mar)" },
  { value: "spring", label: "Primavera (apr–giu)" },
  { value: "summer", label: "Estate (lug–set)" },
  { value: "fall", label: "Autunno (ott–dic)" },
];
const sortOptions = [
  { value: catalogDefaults.sort, label: "Più recenti" },
  { value: "first_air_date.asc", label: "Meno recenti" },
  { value: "popularity.desc", label: "Popolarità" },
  { value: "vote_average.desc", label: "Voto più alto" },
];

function usePagedResults<T extends { id?: number }>(
  enabled: boolean,
  fetchPage: (page: number, signal: AbortSignal) => Promise<CatalogPage<T>>
) {
  const request = useRef<AbortController | null>(null);
  const started = useRef<typeof fetchPage | null>(null);
  const [results, setResults] = useState<T[]>([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async (nextPage: number) => {
    if (nextPage > 1 && request.current) return;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setError(false);
    if (nextPage === 1) {
      setResults([]);
      setPage(0);
      setHasMore(false);
    }

    try {
      const data = await fetchPage(nextPage, controller.signal);
      if (controller.signal.aborted) return;
      setResults((previous) => {
        const merged = new Map((nextPage === 1 ? [] : previous).map((item) => [item.id, item]));
        for (const item of data.results) merged.set(item.id, item);
        return [...merged.values()];
      });
      setPage(nextPage);
      setHasMore(data.hasMore);
    } catch {
      if (!controller.signal.aborted) setError(true);
    } finally {
      if (request.current === controller) {
        request.current = null;
        setLoading(false);
      }
    }
  }, [fetchPage]);

  useEffect(() => {
    if (!enabled || started.current === fetchPage) return;
    started.current = fetchPage;
    void load(1);
  }, [enabled, fetchPage, load]);

  useEffect(() => () => {
    request.current?.abort();
    request.current = null;
    started.current = null;
  }, []);

  return { results, hasMore, error, loading, loadNext: () => load(page + 1) };
}

function CatalogSelect({ label, all, value, options, onChange }: {
  label: string;
  all?: string;
  value: string;
  options: CatalogOption[];
  onChange: (value: string) => void;
}) {
  return (
    <label>
      {label}
      <select aria-label={label} value={value} onChange={(event) => onChange(event.target.value)}>
        {all && <option value="">{all}</option>}
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </label>
  );
}

function sectionGenres(section: string) {
  return section === "anime" || section === "film" ? genres : genres.filter(({ value }) => value !== "16");
}

function CatalogPoster({ title, onOpenDrama }: { title: CatalogTitle; onOpenDrama: (drama: Drama) => void }) {
  const artwork = title.image || title.backdrop;
  const content = <>
    <div className="sk-catalog-poster-art">
      {artwork && <img src={artwork} alt="" loading="lazy" decoding="async" width="342" height="513"
        onError={(event) => {
          const image = event.currentTarget;
          if (title.backdrop && image.getAttribute("src") !== title.backdrop) image.src = title.backdrop;
          else image.hidden = true;
        }} />}
    </div>
    <span><strong>{title.title}</strong>{title.firstAir && <small>{title.firstAir.slice(0, 4)}</small>}</span>
  </>;
  return <li>{title.movie ? (
    <a className="sk-catalog-poster" href={`https://www.themoviedb.org/movie/${title.id}`}
      target="_blank" rel="noreferrer" aria-label={`Apri la scheda TMDb di ${title.title}`}>{content}</a>
  ) : (
    <button type="button" className="sk-catalog-poster" onClick={() => onOpenDrama(title)}>{content}</button>
  )}</li>;
}

type CatalogProps = {
  active: boolean;
  api: ReturnType<typeof createCatalogApi>;
  searchInput: Ref<HTMLInputElement>;
  imageUrl: (path: string, size?: string) => string;
  onOpenDrama: (drama: Drama) => void;
  onOpenActor: (actor: CastMember) => void;
};

export function DramaCatalog({ active, api, searchInput, imageUrl, onOpenDrama, onOpenActor }: CatalogProps) {
  const [draftQuery, setDraftQuery] = useState("");
  const [draft, setDraft] = useState(catalogDefaults);
  const [criteria, setCriteria] = useState({ query: "", filters: catalogDefaults });
  const [showFilters, setShowFilters] = useState(false);
  const [showAllGenres, setShowAllGenres] = useState(false);
  const filterPanel = useRef<HTMLDivElement>(null);

  const loadTitles = useCallback((page: number, signal: AbortSignal) =>
    api.queryPage(criteria.query, criteria.filters, page, signal), [api, criteria]);
  const loadActors = useCallback((page: number, signal: AbortSignal) =>
    api.searchActors(criteria.query, page, signal), [api, criteria.query]);
  const titles = usePagedResults(active, loadTitles);
  const actors = usePagedResults(active && !!criteria.query, loadActors);
  const hasFilters = Object.keys(catalogDefaults).some((key) => {
    const field = key as keyof CatalogFilters;
    return criteria.filters[field] !== catalogDefaults[field];
  });

  const setField = (field: keyof CatalogFilters, value: string) =>
    setDraft((current) => ({ ...current, [field]: value }));

  const applyFilters = (filters = draft) => {
    const yearInput = filterPanel.current?.querySelector<HTMLInputElement>("input");
    if (yearInput && !yearInput.validity.valid) {
      setShowFilters(true);
      window.requestAnimationFrame(() => yearInput.reportValidity());
      return false;
    }
    setDraft(filters);
    setCriteria({ query: draftQuery.trim().replace(/\s+/g, " "), filters });
    return true;
  };

  const clearFilters = () => {
    setDraftQuery("");
    setDraft(catalogDefaults);
    setCriteria({ query: "", filters: catalogDefaults });
  };

  return (
    <section className="sk-catalog" aria-labelledby="sk-catalog-title" hidden={!active}>
      <header className="sk-catalog-heading">
        <SakuraIcon name="drama" />
        <h1 id="sk-catalog-title">Drama</h1>
      </header>
      <form className="sk-catalog-search" onSubmit={(event) => { event.preventDefault(); applyFilters(); }}>
        <label className="sk-catalog-search-input">
          <SakuraIcon name="search" />
          <input ref={searchInput} type="search" aria-label="Cerca drama, anime e attori"
            placeholder="Titolo internazionale, originale o attore…" value={draftQuery} onChange={(event) => setDraftQuery(event.target.value)} />
        </label>
        <button type="submit" className="sk-catalog-button">Cerca</button>
        <button type="button" className="sk-catalog-button sk-catalog-filter-button" aria-label="Filtri"
          aria-expanded={showFilters} aria-controls="sk-catalog-filters" onClick={() => setShowFilters((visible) => !visible)}>
          <SakuraIcon name="filter" />
        </button>
      </form>

      <div className="sk-catalog-sections" role="group" aria-label="Sezioni catalogo">
        {catalogSections.map(({ value, label }) => (
          <button type="button" key={value} aria-pressed={criteria.filters.section === value}
            onClick={() => applyFilters({ ...draft, section: value, genre: "", ...(value === "film" ? { status: "" } : {}) })}>
            {label}
          </button>
        ))}
      </div>

      <div className="sk-catalog-regions" role="group" aria-label="Regioni">
        {[...quickCountries, { value: "other", label: "Altre regioni", icon: "🌏" }].map(({ value, label, icon }) => (
          <button type="button" key={value} aria-pressed={criteria.filters.country === value}
            onClick={() => applyFilters({ ...draft, country: value })}>
            <span aria-hidden="true">{icon}</span>
            {label}
          </button>
        ))}
      </div>

      <div className="sk-catalog-filters" ref={filterPanel} id="sk-catalog-filters" hidden={!showFilters}>
        <div className="sk-catalog-filter-grid">
          <CatalogSelect label="Paese" all="Tutti i paesi" value={draft.country} options={[...initialCountries, { value: "other", label: "Altre regioni asiatiche" }]} onChange={(value) => setField("country", value)} />
          <label>
            Anno di debutto
            <input type="number" min="1" max="9999" step="1" value={draft.year} placeholder="Tutti gli anni"
              onChange={(event) => setField("year", event.target.value)} />
          </label>
          <CatalogSelect label="Stagione" all="Tutte le stagioni" value={draft.season} options={seasons} onChange={(value) => setField("season", value)} />
          <CatalogSelect label="Genere" all="Tutti i generi" value={draft.genre} options={sectionGenres(draft.section)} onChange={(value) => setField("genre", value)} />
          <CatalogSelect label="Piattaforma (Italia)" all="Tutte le piattaforme" value={draft.provider} options={platforms} onChange={(value) => setField("provider", value)} />
          {draft.section !== "film" && <CatalogSelect label="Stato" all="Tutti gli stati" value={draft.status} options={broadcastStatuses} onChange={(value) => setField("status", value)} />}
          {draftQuery.trim() ? <p className="sk-catalog-muted">La ricerca per nome usa l’ordine di rilevanza.</p>
            : <CatalogSelect label="Ordina per" value={draft.sort} options={sortOptions} onChange={(value) => setField("sort", value)} />}
        </div>
        <div className="sk-catalog-filter-actions">
          <button type="button" className="sk-catalog-link" onClick={clearFilters}>Azzera filtri</button>
          <button type="button" className="sk-catalog-button" onClick={() => {
            if (applyFilters()) setShowFilters(false);
          }}>Applica filtri</button>
        </div>
      </div>

      <section aria-labelledby="sk-catalog-genres">
        <header className="sk-catalog-section-head">
          <h2 id="sk-catalog-genres">Generi</h2>
          <div className="sk-catalog-genre-links">
            <button type="button" className="sk-catalog-link" aria-expanded={showAllGenres}
              onClick={() => setShowAllGenres((visible) => !visible)}>{showAllGenres ? "Mostra meno" : "Vedi tutti →"}</button>
          </div>
        </header>
        <div className="sk-catalog-genres">
          {sectionGenres(criteria.filters.section).slice(0, showAllGenres ? undefined : 4).map(({ value, label, art }) => (
            <button type="button" key={value} aria-pressed={criteria.filters.genre === value}
              onClick={() => applyFilters({ ...draft, genre: criteria.filters.genre === value ? "" : value })}>
              {art && <img src={`/sakura-genres/${art}.webp`} alt="" />}
              <span>{label}</span>
            </button>
          ))}
        </div>
      </section>

      {!!criteria.query && (actors.results.length > 0 || actors.hasMore || actors.error || actors.loading) && (
        <section aria-labelledby="sk-catalog-actors" aria-busy={actors.loading}>
          <header className="sk-catalog-section-head"><h2 id="sk-catalog-actors">Attori trovati</h2></header>
          <ul className="sk-catalog-actors">
            {actors.results.map((actor) => (
              <li key={actor.id}>
                <button type="button" onClick={() => onOpenActor(actor)}>
                  {actor.profile_path ? <img src={imageUrl(actor.profile_path, "w185")} alt="" loading="lazy" /> : <SakuraIcon name="profile" />}
                  <strong>{actor.name}</strong>
                  {actor.knownFor && <small>{actor.knownFor}</small>}
                </button>
              </li>
            ))}
          </ul>
          {actors.loading && <p className="sk-catalog-muted" role="status">Ricerca degli attori…</p>}
          {actors.error && <p className="sk-catalog-muted" role="alert">Impossibile caricare gli attori.</p>}
          {(actors.hasMore || actors.error) && (
            <button type="button" className="sk-catalog-button sk-catalog-more" disabled={actors.loading} onClick={actors.loadNext}>
              {actors.error ? "Riprova la ricerca di attori" : "Carica altri attori"}
            </button>
          )}
        </section>
      )}

      <section aria-labelledby="sk-catalog-results" aria-busy={titles.loading}>
        <header className="sk-catalog-section-head">
          <h2 id="sk-catalog-results">{criteria.query ? `Risultati per “${criteria.query}”` : hasFilters ? "Risultati" : "Novità in catalogo"}</h2>
          {(hasFilters || criteria.query) && <button type="button" className="sk-catalog-link" onClick={clearFilters}>Azzera</button>}
        </header>
        {titles.results.length > 0 && (
          <ul className="sk-catalog-posters">
            {titles.results.map((title) => <CatalogPoster key={title.id} title={title} onOpenDrama={onOpenDrama} />)}
          </ul>
        )}
        {titles.loading && <p className="sk-catalog-muted" role="status">Caricamento dei titoli…</p>}
        {!titles.loading && !titles.error && !titles.results.length && (
          <p className="sk-catalog-muted">{titles.hasMore ? "Nessun titolo nelle pagine caricate. Puoi continuare la ricerca." : "Nessun titolo trovato."}</p>
        )}
        {titles.error && <p className="sk-catalog-muted" role="alert">Impossibile caricare i titoli. Riprova.</p>}
        {(titles.hasMore || titles.error) && (
          <button type="button" className="sk-catalog-button sk-catalog-more" disabled={titles.loading} onClick={titles.loadNext}>
            {titles.error ? "Riprova" : "Carica altri titoli"}
          </button>
        )}
      </section>


    </section>
  );
}
