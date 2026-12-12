import { useCallback, useEffect, useRef, useState } from "react";
import type { Ref } from "react";
import type { CastMember, Drama } from "./appTypes";
import { broadcastStatuses, catalogDefaults, catalogSections, genres, initialCountries, normalizeCatalogSearch, platforms, quickCountries } from "./catalogData";
import type { CatalogFilters, CatalogOption, CatalogPage, CatalogTitle, TitleLanguage, createCatalogApi } from "./catalogData";
import { SakuraIcon } from "./SakuraHome";
import "./DramaCatalog.css";

const seasons = [
  { value: "winter", label: "Inverno (gen–mar)" },
  { value: "spring", label: "Primavera (apr–giu)" },
  { value: "summer", label: "Estate (lug–set)" },
  { value: "fall", label: "Autunno (ott–dic)" },
];
const availabilityOptions = [
  { value: "free", label: "Gratis (anche con pubblicità)" },
  { value: "subscription", label: "Incluso in abbonamento" },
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
  const panel = useRef<HTMLDialogElement>(null);
  const current = options.find((option) => option.value === value)?.label || all || "";
  const choose = (next: string) => { onChange(next); panel.current?.close(); };
  return (
    <div className="sk-catalog-select">
      <span>{label}</span>
      <button type="button" aria-haspopup="dialog" aria-label={`${label}: ${current}`}
        onClick={() => panel.current?.showModal()}>
        {current} <span aria-hidden="true">▾</span>
      </button>
      <dialog ref={panel} className="sk-catalog-select-panel" aria-label={label}
        onClick={(event) => { if (event.target === event.currentTarget) panel.current?.close(); }}>
        <h3>{label}</h3>
        {all && <button type="button" aria-pressed={!value} onClick={() => choose("")}>
          {all}{!value && <span aria-hidden="true">🌸</span>}
        </button>}
        {options.map((option) => <button key={option.value} type="button"
          aria-pressed={value === option.value} onClick={() => choose(option.value)}>
          {option.label}{value === option.value && <span aria-hidden="true">🌸</span>}
        </button>)}
      </dialog>
    </div>
  );
}

const countries = [...initialCountries, { value: "other", label: "Altre regioni asiatiche" }];
const multiFilters = [
  { field: "country", label: "Paesi", options: countries },
  { field: "genre", label: "Generi", options: genres },
  { field: "provider", label: "Piattaforme in Italia", options: platforms },
] as const;

function CatalogPoster({ title, onOpenDrama, watched, onToggleFilm, canTrackFilms, titleLanguage, saved, onToggleSave }: {
  title: CatalogTitle; onOpenDrama: (drama: Drama) => void; watched: boolean;
  onToggleFilm: (film: CatalogTitle) => void; canTrackFilms: boolean; titleLanguage: TitleLanguage;
  saved: boolean; onToggleSave: (drama: Drama) => void;
}) {
  const visibleTitle = titleLanguage === "original" ? title.originalTitle || title.title : title.title;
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
    <span><strong>{visibleTitle}</strong>{titleLanguage !== "original" && title.originalTitle && title.originalTitle !== visibleTitle && <small>{title.originalTitle}</small>}{(title.country || title.firstAir) && <small>{[title.country, title.firstAir?.slice(0, 4)].filter(Boolean).join(" · ")}</small>}{(title.catalogEpisodeCount || title.runtime) && <small>{[title.catalogEpisodeCount ? `${title.catalogEpisodeCount} ep.` : "", title.runtime ? `${title.runtime} min` : ""].filter(Boolean).join(" · ")}</small>}{title.score && <small>TMDb · {title.score}/10{title.voteCount ? ` · ${title.voteCount} ${title.voteCount === 1 ? "voto" : "voti"}` : ""}</small>}{!!title.italianPlatformNames?.length && <small>{title.italianPlatformNames.join(", ")}</small>}</span>
  </>;
  return <li>{title.movie ? (
    <>
    <a className="sk-catalog-poster" href={`https://www.themoviedb.org/movie/${title.id}`}
      target="_blank" rel="noreferrer" aria-label={`Apri la scheda TMDb di ${title.title}`}>{content}</a>
    <button type="button" className="sk-add-pill sk-film-mark" disabled={!canTrackFilms}
      aria-label={`Segna ${title.title} come visto`} aria-pressed={watched} onClick={() => onToggleFilm(title)}>{watched ? "Visto" : "Segna visto"}</button>
    </>
  ) : (
    <>
      <button type="button" className="sk-catalog-poster" onClick={() => onOpenDrama(title)}>{content}</button>
      <button type="button" className="sk-add-pill sk-film-mark" disabled={!canTrackFilms}
        aria-label={`${saved ? "Rimuovi da Da iniziare" : "Salva in Da iniziare"}: ${visibleTitle}`}
        aria-pressed={saved} onClick={() => onToggleSave(title)}>{saved ? "Salvato" : "Salva"}</button>
    </>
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
  viewerId: string;
  preferredPlatforms: string[];
  isSaved: (id: number) => boolean;
  isCompleted: (drama: Drama) => boolean;
  onToggleSave: (drama: Drama) => void;
  titleLanguage: TitleLanguage;
};

export function DramaCatalog({ active, featuredDramas, followedActors, api, searchInput, imageUrl, onOpenDrama, onOpenActor, watchedFilms, onToggleFilm, canTrackFilms, viewerId, preferredPlatforms, titleLanguage, isSaved, isCompleted, onToggleSave }: CatalogProps) {
  const [actorMode, setActorMode] = useState(false);
  const [hideWatched, setHideWatched] = useState(false);
  const [draftQuery, setDraftQuery] = useState("");
  const [draft, setDraft] = useState(catalogDefaults);
  const [criteria, setCriteria] = useState({ query: "", filters: catalogDefaults });
  const [showFilters, setShowFilters] = useState(false);
  const [showAllGenres, setShowAllGenres] = useState(false);
  const [historyChange, setHistoryChange] = useState<{ key: string; entries: string[] }>();
  const historyKey = `sakura:catalog-search:${viewerId}:${actorMode ? "actors" : "titles"}`;
  function readHistory(): string[] {
    try {
      const entries: unknown = JSON.parse(localStorage.getItem(historyKey) || "[]");
      return Array.isArray(entries) ? entries.filter((entry): entry is string => typeof entry === "string").slice(0, 6) : [];
    } catch { return []; }
  }
  const history = historyChange?.key === historyKey ? historyChange.entries : readHistory();
  const searchTerm = normalizeCatalogSearch(draftQuery);
  const suggestions = searchTerm.length >= 2 && !actorMode ? [...new Set(featuredDramas
    .filter((drama) => [drama.title, drama.originalTitle].some((title) => title && normalizeCatalogSearch(title).includes(searchTerm)))
    .map(({ title }) => title))].filter((title) => title !== criteria.query).slice(0, 4) : [];

  function saveHistory(entries: string[]) {
    setHistoryChange({ key: historyKey, entries });
    try { localStorage.setItem(historyKey, JSON.stringify(entries)); } catch {}
  }

  const filterPanel = useRef<HTMLDivElement>(null);

  const loadTitles = useCallback((page: number, signal: AbortSignal) =>
    api.queryPage(criteria.query, criteria.filters, page, signal, titleLanguage), [api, criteria, titleLanguage]);
  const loadActors = useCallback((page: number, signal: AbortSignal) =>
    api.searchActors(criteria.query, page, signal), [api, criteria.query]);
  const loadFeatured = useCallback((_: number, signal: AbortSignal) => api.featuredActors(featuredDramas, signal), [api, featuredDramas]);
  const titles = usePagedResults(active && !actorMode, loadTitles);
  const featured = usePagedResults(active && actorMode && !criteria.query && featuredDramas.length > 0, loadFeatured);
  const actors = usePagedResults(active && !!criteria.query, loadActors);
  const visibleTitles = hideWatched ? titles.results.filter((title) =>
    !(title.movie ? Object.hasOwn(watchedFilms, title.id) : isCompleted(title))) : titles.results;
  const actorResults = criteria.query ? actors : featured;
  const hasFilters = Object.keys(catalogDefaults).some((key) => {
    const field = key as keyof CatalogFilters;
    return criteria.filters[field] !== catalogDefaults[field];
  });

  const setField = (field: keyof CatalogFilters, value: string) =>
    setDraft((current) => ({ ...current, [field]: value }));

  const applyFilters = (filters = draft, value = draftQuery) => {
    const invalid = Array.from(filterPanel.current?.querySelectorAll<HTMLInputElement>('input[type="number"]') || [])
      .find((input) => !input.validity.valid);
    if (invalid) {
      setShowFilters(true);
      window.requestAnimationFrame(() => invalid.reportValidity());
      return false;
    }
    setDraft(filters);
    setCriteria({ query: value.trim().replace(/\s+/g, " "), filters });
    return true;
  };

  const runSearch = (value: string) => {
    const query = value.trim().replace(/\s+/g, " ");
    if (actorMode) setCriteria((current) => ({ ...current, query }));
    else if (!applyFilters(draft, query)) return;
    setDraftQuery(query);
    if (query) saveHistory([query, ...history.filter((entry) => entry.toLocaleLowerCase("it") !== query.toLocaleLowerCase("it"))].slice(0, 6));
  };

  useEffect(() => {
    if (!active || showFilters) return;
    const query = draftQuery.trim().replace(/\s+/g, " ");
    if (query === criteria.query || query.length < 2) return;
    const timeout = window.setTimeout(() => {
      setCriteria((current) => ({ ...current, query }));
      const recent = readHistory();
      saveHistory([query, ...recent.filter((entry) => normalizeCatalogSearch(entry) !== normalizeCatalogSearch(query))].slice(0, 6));
    }, 350);
    return () => window.clearTimeout(timeout);
  }, [active, showFilters, draftQuery, criteria.query, historyKey]);

  const clearSearch = () => {
    setDraftQuery("");
    setCriteria((current) => current.query ? { ...current, query: "" } : current);
  };

  const clearFilters = () => {
    setHideWatched(false);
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
        runSearch(draftQuery); }}>
        <div className="sk-catalog-search-input">
          <SakuraIcon name="search" />
          <input ref={searchInput} type="search" aria-label={actorMode ? "Cerca attori" : "Cerca titoli"}
            placeholder={actorMode ? "Nome originale o internazionale…" : "Titolo internazionale o originale…"} value={draftQuery} onChange={(event) => {
              if (!event.target.value) clearSearch();
              else {
                setDraftQuery(event.target.value);
                if (event.target.value.trim().length < 2) setCriteria((current) => ({ ...current, query: "" }));
              }
            }} />
          {(draftQuery || criteria.query) && <button type="button" className="sk-catalog-clear-search"
            aria-label="Cancella ricerca" onClick={clearSearch}>×</button>}
        </div>
        {!actorMode && <button type="button" className="sk-catalog-button sk-catalog-filter-button"
          aria-label={hasFilters ? "Filtri, alcuni attivi" : "Filtri"} data-active={hasFilters || undefined}
          aria-expanded={showFilters} aria-controls="sk-catalog-filters" onClick={() => setShowFilters((visible) => !visible)}>
          <SakuraIcon name="filter" /> <span>Filtri</span>
          {hasFilters && <span className="sk-catalog-filter-dot" aria-hidden="true" />}
        </button>}
      </form>

      {!draftQuery && history.length > 0 && <div className="sk-catalog-sections" role="group" aria-label="Ricerche recenti">
        {history.map((entry) => <button type="button" key={entry} onClick={() => runSearch(entry)}>{entry}</button>)}
        <button type="button" onClick={() => saveHistory([])}>Cancella cronologia</button>
      </div>}
      {suggestions.length > 0 && <div className="sk-catalog-sections" role="group" aria-label="Titoli suggeriti">
        {suggestions.map((entry) => <button type="button" key={entry} onClick={() => runSearch(entry)}>{entry}</button>)}
      </div>}

      {!actorMode && <>
            {(criteria.filters.section !== "drama" || criteria.filters.country) && <div className="sk-catalog-active" role="group" aria-label="Filtri attivi">
        {criteria.filters.section !== "drama" && <button type="button" aria-label="Rimuovi filtro tipo"
          onClick={() => applyFilters({ ...draft, section: "drama" })}>
          {catalogSections.find(({ value }) => value === criteria.filters.section)?.label} ✕
        </button>}
        {criteria.filters.country && <button type="button" aria-label="Rimuovi filtro paese"
          onClick={() => applyFilters({ ...draft, country: "" })}>
          {[...quickCountries, { value: "other", label: "Altre regioni" }]
            .find(({ value }) => value === criteria.filters.country)?.label || criteria.filters.country} ✕
        </button>}
      </div>}

      <div className="sk-catalog-filters" ref={filterPanel} id="sk-catalog-filters" hidden={!showFilters}>
        {preferredPlatforms.length > 0 && <button type="button" className="sk-catalog-link" onClick={() => {
          if (applyFilters({ ...draft, provider: preferredPlatforms.join("|") })) setShowFilters(false);
        }}>Usa le mie piattaforme preferite</button>}
                <h3 className="sk-catalog-filter-title">Tipo</h3>
<div className="sk-catalog-sections" role="group" aria-label="Sezioni catalogo">
        {catalogSections.map(({ value, label }) => (
          <button type="button" key={value} aria-pressed={draft.section === value}
            onClick={() => setDraft((current) => ({ ...current, section: value, genre: "", ...(value === "film" ? { status: "", minEpisodes: "", maxEpisodes: "" } : {}) }))}>
            {label}
          </button>
        ))}
      </div>

        <h3 className="sk-catalog-filter-title">Paese</h3>
        <div className="sk-catalog-regions" role="group" aria-label="Regioni">
        {[...quickCountries.filter(({ value }) => !value), ...quickCountries.filter(({ value }) => value),
          { value: "other", label: "Altre regioni" }].map(({ value, label }) => (
          <button type="button" key={value} aria-pressed={value ? draft.country.split("|").includes(value) : !draft.country}
            onClick={() => setField("country", value)}>
            {label}
          </button>
        ))}
      </div>

      
        <div className="sk-catalog-filter-grid">
          {multiFilters.map(({ field, label, options }) => <details className="sk-catalog-multi" key={field}>
            <summary>{label}{draft[field] ? ` (${draft[field].split("|").length})` : ""}</summary>
            {field === "genre" && <p className="sk-catalog-muted">I generi selezionati devono essere presenti nel titolo.</p>}
            {options.map(({ value, label: option }) => <label key={value}>
              <input type="checkbox" checked={draft[field].split("|").includes(value)} onChange={(event) => {
                const selected = draft[field].split("|").filter(Boolean);
                setField(field, (event.target.checked ? [...selected, value] : selected.filter((item) => item !== value)).join("|"));
              }} />{option}
            </label>)}
          </details>)}
          <label>Anno di debutto da
            <input type="number" min="1" max={draft.yearEnd || "9999"} step="1" value={draft.year}
              onChange={(event) => setField("year", event.target.value)} />
          </label>
          <label>Anno di debutto fino a
            <input type="number" min={draft.year || "1"} max="9999" step="1" value={draft.yearEnd}
              onChange={(event) => setDraft((current) => ({ ...current, yearEnd: event.target.value, season: "" }))} />
          </label>
          {!draft.yearEnd && <CatalogSelect label="Stagione di debutto" all="Tutte le stagioni" value={draft.season} options={seasons} onChange={(value) => setField("season", value)} />}
          <label>Voto minimo TMDb su 10
            <input type="number" min="0" max="10" step=".1" value={draft.minScore}
              onChange={(event) => setField("minScore", event.target.value)} />
          </label>
          {([
            ["minEpisodes", "maxEpisodes", "Numero episodi"],
            ["minRuntime", "maxRuntime", draft.section === "film" ? "Durata film (min)" : "Durata episodio (min)"],
          ] as const).filter(([min]) => draft.section !== "film" || min !== "minEpisodes").map(([min, max, label]) =>
            <fieldset className="sk-catalog-range" key={min}>
              <legend>{label}</legend>
              <label>Da <input type="number" min="1" max={draft[max] || undefined} value={draft[min]} onChange={(event) => setField(min, event.target.value)} /></label>
              <label>A <input type="number" min={draft[min] || "1"} value={draft[max]} onChange={(event) => setField(max, event.target.value)} /></label>
            </fieldset>)}
          <CatalogSelect label="Modalità di visione in Italia" all="Tutte le modalità" value={draft.availability}
            options={availabilityOptions} onChange={(value) => setField("availability", value)} />
          {draft.section !== "film" && <CatalogSelect label="Stato" all="Tutti gli stati" value={draft.status} options={broadcastStatuses} onChange={(value) => setField("status", value)} />}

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
            <button type="button" key={value} aria-pressed={draft.genre === value}
              onClick={() => { setField("genre", draft.genre === value ? "" : value); }}>
              {art && <img src={`/sakura-genres/${art}.webp`} alt="" />}
              <span>{label}</span>
            </button>
          ))}
        </div>
      </section>
        <label className="sk-catalog-watched-filter"><input type="checkbox" checked={hideWatched}
          onChange={(event) => setHideWatched(event.target.checked)} /> Escludi già visti</label>
        <div className="sk-catalog-filter-actions">
          <button type="button" className="sk-catalog-link" onClick={clearFilters}>Azzera filtri</button>
          <button type="button" className="sk-catalog-button" onClick={() => {
            if (applyFilters()) setShowFilters(false);
          }}>Applica filtri</button>
        </div>
      </div>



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
        <header className="sk-catalog-section-head">
          <h2 id="sk-catalog-results">{criteria.query ? `Risultati per “${criteria.query}”` : criteria.filters.sort === "first_air_date.desc" ? "Novità in catalogo" : hasFilters ? "Risultati" : "Drama popolari dell’ultimo anno"}</h2>
          {!criteria.query && <CatalogSelect label="Ordina per" value={criteria.filters.sort} options={sortOptions}
            onChange={(sort) => applyFilters({ ...criteria.filters, sort }, criteria.query)} />}
          {(hasFilters || criteria.query || hideWatched) && <button type="button" className="sk-catalog-link" onClick={clearFilters}>Azzera</button>}
        </header>
        {(hideWatched || criteria.filters.availability || multiFilters.some(({ field }) => criteria.filters[field])) && <div className="sk-catalog-sections" role="group" aria-label="Filtri attivi">
          {criteria.filters.availability && <button type="button" aria-label="Rimuovi filtro Modalità di visione"
            onClick={() => applyFilters({ ...criteria.filters, availability: "" }, criteria.query)}>
            {availabilityOptions.find(({ value }) => value === criteria.filters.availability)?.label} ×
          </button>}
          {hideWatched && <button type="button" aria-label="Rimuovi filtro Escludi già visti" onClick={() => setHideWatched(false)}>
            Escludi già visti ×
          </button>}
          {multiFilters.flatMap(({ field, options }) => criteria.filters[field].split("|").filter(Boolean).map((value) => {
            const option = options.find((item) => item.value === value)?.label || value;
            return <button type="button" key={`${field}:${value}`} aria-label={`Rimuovi filtro ${option}`}
              onClick={() => applyFilters({ ...criteria.filters, [field]: criteria.filters[field].split("|").filter((item) => item !== value).join("|") })}>
              {option} ×
            </button>;
          }))}
        </div>}
        {visibleTitles.length > 0 && <p className="sk-catalog-muted" aria-live="polite">{titles.hasMore ? `Almeno ${visibleTitles.length} titoli trovati` : `${visibleTitles.length} ${visibleTitles.length === 1 ? "titolo trovato" : "titoli trovati"}`}</p>}
        {visibleTitles.length > 0 && (
          <ul className="sk-catalog-posters">
            {visibleTitles.map((title) => <CatalogPoster key={title.id} title={title} onOpenDrama={onOpenDrama}
              watched={Object.hasOwn(watchedFilms, title.id)} onToggleFilm={onToggleFilm} canTrackFilms={canTrackFilms} titleLanguage={titleLanguage}
              saved={isSaved(title.id)} onToggleSave={onToggleSave} />)}
          </ul>
        )}
        {titles.loading && <p className="sk-catalog-muted" role="status">Caricamento dei titoli…</p>}
        {!titles.loading && !titles.error && !visibleTitles.length && (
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
