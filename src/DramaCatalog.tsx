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
  { value: catalogDefaults.sort, label: "Più popolari dell’ultimo anno" },
  { value: "first_air_date.desc", label: "Più recenti" },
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

function CatalogPoster({ title, onOpenDrama, watched, onToggleFilm, canTrackFilms }: {
  title: CatalogTitle; onOpenDrama: (drama: Drama) => void; watched: boolean;
  onToggleFilm: (film: CatalogTitle) => void; canTrackFilms: boolean;
}) {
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
    <span><strong>{title.title}</strong>{(title.country || title.firstAir) && <small>{[title.country, title.firstAir?.slice(0, 4)].filter(Boolean).join(" · ")}</small>}</span>
  </>;
  return <li>{title.movie ? (
    <>
    <a className="sk-catalog-poster" href={`https://www.themoviedb.org/movie/${title.id}`}
      target="_blank" rel="noreferrer" aria-label={`Apri la scheda TMDb di ${title.title}`}>{content}</a>
    <button type="button" className="sk-add-pill sk-film-mark" disabled={!canTrackFilms}
      aria-label={`Segna ${title.title} come visto`} aria-pressed={watched} onClick={() => onToggleFilm(title)}>{watched ? "Visto" : "Segna visto"}</button>
    </>
  ) : (
    <button type="button" className="sk-catalog-poster" onClick={() => onOpenDrama(title)}>{content}</button>
  )}</li>;
}

type CatalogProps = {
  active: boolean;
  featuredDramas: Drama[];
  followedActors: { id: number; name: string }[];
  api: ReturnType<typeof createCatalogApi>;
  searchInput: Ref<HTMLInputElement>;
  imageUrl: (path: string, size?: string) => string;
  onOpenDrama: (drama: Drama) => void;
  onOpenActor: (actor: CastMember) => void;
  watchedFilms: Record<number, string>;
  onToggleFilm: (film: CatalogTitle) => void;
  canTrackFilms: boolean;
};

export function DramaCatalog({ active, featuredDramas, followedActors, api, searchInput, imageUrl, onOpenDrama, onOpenActor, watchedFilms, onToggleFilm, canTrackFilms }: CatalogProps) {
  const [actorMode, setActorMode] = useState(false);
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
  const loadFeatured = useCallback((_: number, signal: AbortSignal) => api.featuredActors(featuredDramas, signal), [api, featuredDramas]);
  const titles = usePagedResults(active && !actorMode, loadTitles);
  const featured = usePagedResults(active && actorMode && !criteria.query && featuredDramas.length > 0, loadFeatured);
  const actors = usePagedResults(active && !!criteria.query, loadActors);
  const actorResults = criteria.query ? actors : featured;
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

  const clearSearch = () => {
    setDraftQuery("");
    setCriteria((current) => current.query ? { ...current, query: "" } : current);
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
        <h1 id="sk-catalog-title">Esplora Drama</h1>
      </header>
      <div className="sk-catalog-sections" role="group" aria-label="Esplora catalogo">
        <button type="button" aria-pressed={!actorMode} onClick={() => setActorMode(false)}>Titoli</button>
        <button type="button" aria-pressed={actorMode} onClick={() => setActorMode(true)}>Attori</button>
      </div>
      <form className="sk-catalog-search" onSubmit={(event) => { event.preventDefault();
        if (actorMode) setCriteria((current) => ({ ...current, query: draftQuery.trim().replace(/\s+/g, " ") }));
        else applyFilters(); }}>
        <div className="sk-catalog-search-input">
          <SakuraIcon name="search" />
          <input ref={searchInput} type="search" aria-label={actorMode ? "Cerca attori" : "Cerca drama e attori"}
            placeholder={actorMode ? "Nome originale o internazionale…" : "Titolo internazionale, originale o attore…"} value={draftQuery} onChange={(event) => {
              if (!event.target.value) clearSearch();
              else setDraftQuery(event.target.value);
            }} />
          {(draftQuery || criteria.query) && <button type="button" className="sk-catalog-clear-search"
            aria-label="Cancella ricerca" onClick={clearSearch}>×</button>}
        </div>
        <button type="submit" className="sk-catalog-button">Cerca</button>
        {!actorMode && <button type="button" className="sk-catalog-button sk-catalog-filter-button" aria-label="Filtri"
          aria-expanded={showFilters} aria-controls="sk-catalog-filters" onClick={() => setShowFilters((visible) => !visible)}>
          <SakuraIcon name="filter" />
        </button>}
      </form>

      {!actorMode && <>
      <div className="sk-catalog-sections" role="group" aria-label="Sezioni catalogo">
        {catalogSections.map(({ value, label }) => (
          <button type="button" key={value} aria-pressed={criteria.filters.section === value}
            onClick={() => applyFilters({ ...draft, section: value, genre: "", ...(value === "film" ? { status: "" } : {}) })}>
            {label}
          </button>
        ))}
      </div>

      <div className="sk-catalog-regions" role="group" aria-label="Regioni">
        {[...quickCountries.filter(({ value }) => !value), ...quickCountries.filter(({ value }) => value),
          { value: "other", label: "Altre regioni" }].map(({ value, label }) => (
          <button type="button" key={value} aria-pressed={criteria.filters.country === value}
            onClick={() => applyFilters({ ...draft, country: value })}>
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
          <CatalogSelect label="Genere" all="Tutti i generi" value={draft.genre} options={genres} onChange={(value) => setField("genre", value)} />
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
            <button type="button" className="sk-catalog-link" aria-expanded={showAllGenres} aria-controls="sk-catalog-genre-grid"
              onClick={() => setShowAllGenres((visible) => !visible)}>{showAllGenres ? "Chiudi generi" : "Mostra generi"}</button>
          </div>
        </header>
        <div className="sk-catalog-genres" id="sk-catalog-genre-grid" hidden={!showAllGenres}>
          {genres.map(({ value, label, art }) => (
            <button type="button" key={value} aria-pressed={criteria.filters.genre === value}
              onClick={() => { if (applyFilters({ ...draft, genre: criteria.filters.genre === value ? "" : value })) setShowAllGenres(false); }}>
              {art && <img src={`/sakura-genres/${art}.webp`} alt="" />}
              <span>{label}</span>
            </button>
          ))}
        </div>
      </section>

      </>}

      {actorMode && !criteria.query && followedActors.length > 0 && (
        <section aria-labelledby="sk-followed-actors">
          <header className="sk-catalog-section-head"><h2 id="sk-followed-actors">Attori che segui</h2></header>
          <div className="sk-catalog-sections">
            {followedActors.map((actor) => <button key={actor.id} type="button"
              onClick={() => onOpenActor({ ...actor, profile_path: "" })}>{actor.name}</button>)}
          </div>
        </section>
      )}

      {(actorMode || (!!criteria.query && (actors.results.length > 0 || actors.hasMore || actors.error || actors.loading))) && (
        <section aria-labelledby="sk-catalog-actors" aria-busy={actorResults.loading}>
          <header className="sk-catalog-section-head"><h2 id="sk-catalog-actors">{criteria.query ? "Attori trovati" : "Dal cast dei drama in evidenza"}</h2></header>
          <ul className="sk-catalog-actors">
            {actorResults.results.map((actor) => (
              <li key={actor.id}>
                <button type="button" onClick={() => onOpenActor(actor)}>
                  {actor.profile_path ? <img src={imageUrl(actor.profile_path, "w185")} alt="" loading="lazy" /> : <SakuraIcon name="profile" />}
                  <strong>{actor.name}</strong>
                  {actor.knownFor && <small>{actor.knownFor}</small>}
                </button>
              </li>
            ))}
          </ul>
          {!actorResults.loading && !actorResults.error && !actorResults.results.length &&
            <p className="sk-catalog-muted">{criteria.query ? "Nessun attore trovato." : "Cerca un attore per nome."}</p>}
          {actorResults.loading && <p className="sk-catalog-muted" role="status">Ricerca degli attori…</p>}
          {actorResults.error && <p className="sk-catalog-muted" role="alert">Impossibile caricare gli attori.</p>}
          {(actorResults.hasMore || actorResults.error) && (
            <button type="button" className="sk-catalog-button sk-catalog-more" disabled={actorResults.loading} onClick={actorResults.loadNext}>
              {actorResults.error ? "Riprova la ricerca di attori" : "Carica altri attori"}
            </button>
          )}
        </section>
      )}

      {!actorMode && <section aria-labelledby="sk-catalog-results" aria-busy={titles.loading}>
        {!criteria.query && <div className="sk-catalog-sections" role="group" aria-label="Ordine dei titoli">
          <button type="button" aria-pressed={criteria.filters.sort === catalogDefaults.sort}
            onClick={() => applyFilters({ ...draft, sort: catalogDefaults.sort })}>In evidenza</button>
          <button type="button" aria-pressed={criteria.filters.sort === "first_air_date.desc"}
            onClick={() => applyFilters({ ...draft, sort: "first_air_date.desc" })}>Ultime uscite</button>
        </div>}
        <header className="sk-catalog-section-head">
          <h2 id="sk-catalog-results">{criteria.query ? `Risultati per “${criteria.query}”` : criteria.filters.sort === "first_air_date.desc" ? "Novità in catalogo" : hasFilters ? "Risultati" : "Drama popolari dell’ultimo anno"}</h2>
          {(hasFilters || criteria.query) && <button type="button" className="sk-catalog-link" onClick={clearFilters}>Azzera</button>}
        </header>
        {titles.results.length > 0 && (
          <ul className="sk-catalog-posters">
            {titles.results.map((title) => <CatalogPoster key={title.id} title={title} onOpenDrama={onOpenDrama}
              watched={Object.hasOwn(watchedFilms, title.id)} onToggleFilm={onToggleFilm} canTrackFilms={canTrackFilms} />)}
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
      </section>}


    </section>
  );
}
