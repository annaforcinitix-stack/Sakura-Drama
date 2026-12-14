import { useEffect, useRef, useState } from "react";
import type { Drama } from "./appTypes";
import { genres, localDateString, quickCountries } from "./catalogData";
import type { CatalogOption, CatalogPage, NewsCategory, NewsFilters, NewsTitle } from "./catalogData";
import { SakuraIcon } from "./SakuraHome";

const categories = ["Drama", "Prossimamente", "On Air"] as const;
type Category = NewsCategory | "Drama" | "Prossimamente";
const defaults: NewsFilters = { regions: [], section: "", period: "", genre: "", providers: [] };
const sections = [
  ["", "Tutte"], ["drama", "Drama"], ["bl", "BL – Boys Love"], ["gl", "GL – Girls Love"],
  ["film", "Film"], ["special", "Speciali e miniserie"],
];
const periods = [["", "Tutti i periodi"], ["today", "Oggi"], ["week", "Questa settimana"], ["month", "Questo mese"], ["upcoming", "Prossime uscite"]];


type NewsProps = {
  loadNews: (filters: NewsFilters, category: NewsCategory, page: number, signal: AbortSignal) => Promise<CatalogPage<NewsTitle>>;
  loadPlatforms: (signal: AbortSignal) => Promise<CatalogOption[]>;
  latest: Drama[];
  upcoming: Drama[];
  airing: Drama[];
  trailers: Drama[];
  onOpenDrama: (drama: Drama) => void;
  onOpenCalendar: () => void;
  onOpenCatalog: () => void;
  isSaved: (id: number) => boolean;
  isFollowed: (id: number) => boolean;
  onSave: (drama: Drama) => void;
  onFollow: (drama: Drama) => void;
  onCategory?: (category: string) => void;
};

export function SakuraNews({ loadNews, loadPlatforms, latest, upcoming, airing, onOpenDrama, onOpenCatalog, isSaved, isFollowed, onSave, onFollow, onCategory }: NewsProps) {
  const [category, setCategory] = useState<Category>("Drama" as Category);
  const [filters, setFilters] = useState(defaults);
  const [draft, setDraft] = useState(defaults);
  const [services, setServices] = useState<CatalogOption[]>([]);
  const [platformStatus, setPlatformStatus] = useState<"loading" | "ready" | "error">("loading");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const [filteredItems, setFilteredItems] = useState<NewsTitle[]>([]);
  const [loading, setLoading] = useState(false);
  const [nextPage, setNextPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState(false);
  const request = useRef<AbortController | null>(null);
  const filtered = filters.regions.length > 0 || !!(filters.section || filters.period || filters.genre || filters.providers.length);

  const useRemote = filtered || category === "Cast";

  useEffect(() => {
    if (!filtersOpen) return;
    const controller = new AbortController();
    setPlatformStatus("loading");
    loadPlatforms(controller.signal).then((options) => {
      if (controller.signal.aborted) return;
      setServices(options);
      setPlatformStatus("ready");
    }).catch(() => { if (!controller.signal.aborted) setPlatformStatus("error"); });
    return () => controller.abort();
  }, [filtersOpen, loadPlatforms]);

  async function load(page: number) {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setError(false);
    if (page === 1) {
      setFilteredItems([]);
      setNextPage(1);
      setHasMore(false);
    }
    try {
      const data = await loadNews(filters, category as NewsCategory, page, controller.signal);
      if (controller.signal.aborted) return;
      setFilteredItems((current) => [...new Map([...current, ...data.results].map((item) => [`${item.category || category}:${item.movie ? "film" : "serie"}:${item.id}`, item])).values()]);
      setHasMore(data.hasMore);
      setNextPage(page + 1);
    } catch {
      if (!controller.signal.aborted) setError(true);
    } finally {
      if (request.current === controller) setLoading(false);
    }
  }

  useEffect(() => {
    if (useRemote) void load(1);
    else { setLoading(false); setError(false); }
    return () => request.current?.abort();
  }, [filters, category, useRemote]);

  const today = localDateString(new Date());
  const isKorean = (drama: Drama) => /corea|KR/i.test(drama.country || "");
  const isChinese = (drama: Drama) => /cina|taiwan|CN|TW/i.test(drama.country || "");
  const recent = [...latest].sort((a, b) => (b.firstAir || "").localeCompare(a.firstAir || ""));
  const dramaItems = [...recent.filter(isKorean).slice(0, 9), ...recent.filter(isChinese).slice(0, 1)];
  const sources = [
    ["Drama", dramaItems],
    ["Prossimamente", [...upcoming.filter((drama) => drama.firstAir && drama.firstAir > today && isKorean(drama)), ...upcoming.filter((drama) => drama.firstAir && drama.firstAir > today && !isKorean(drama)).slice(0, 2)]],
    ["On Air", airing.filter((drama) => drama.nextAirDate && drama.nextAirDate >= today)],
  ] as const;
  const allItems: NewsTitle[] = useRemote ? filteredItems : sources
    .filter(([kind]) => category === kind)
    .flatMap(([kind, dramas]) => dramas.map((drama) => ({ ...drama, category: kind as NewsTitle["category"] })));
  const readable = allItems.filter((drama) =>
    /[A-Za-z]/.test(drama.title) &&
    !(drama.genreIds || []).some((id) => [10764, 10767, 10763, 10762, 16, 99, 10765].includes(id)));
  const quality = readable.filter((drama) => !(drama.genreIds || []).length || (drama.genreIds || []).some((id) => [18, 35, 9648, 10749, 10751, 10759].includes(id))).filter((drama) => (drama.popularity ?? 0) >= 12 || (drama.voteCount ?? 0) >= 30);
  const pool = category === "Drama" ? readable : quality.length ? quality : readable;
  const items = category !== "On Air" ? pool : [...pool].sort((a, b) =>
    (a.firstAir || a.nextAirDate || "9999").localeCompare(b.firstAir || b.nextAirDate || "9999") ||
    (b.popularity ?? 0) - (a.popularity ?? 0));
  const appliedCount = [filters.regions.length, filters.section, filters.period, filters.genre, filters.providers.length].filter(Boolean).length;

  function toggle(field: "regions" | "providers", value: string) {
    setDraft((current) => ({ ...current, [field]: current[field].includes(value)
      ? current[field].filter((item) => item !== value) : [...current[field], value] }));
  }

  return (
    <section className="sk-news sk-catalog" aria-labelledby="sk-news-title">
      <header className="sk-catalog-heading">
        <SakuraIcon name="news" />
        <div><h1 id="sk-news-title">Sakura News</h1><p>Uscite future e nuovi episodi da TMDb</p></div>
        <button type="button" className="sk-news-filter-trigger" aria-haspopup="dialog" onClick={() => {
          setDraft(filters);
          setFiltersOpen(true);
          dialog.current?.showModal();
        }}>Filtri{appliedCount ? ` (${appliedCount})` : ""}</button>
      </header>
      <div className="sk-news-tabs" role="group" aria-label="Categorie di Sakura News">
        {categories.map((name) => (
          <button type="button" key={name} aria-pressed={category === name} onClick={() => { setCategory(name); onCategory?.(name); }}>{name}</button>
        ))}
      </div>
      <dialog ref={dialog} className="sk-news-filter-panel" aria-labelledby="sk-news-filter-title"
        onClose={() => setFiltersOpen(false)}>
        <form onSubmit={(event) => {
          event.preventDefault();
          setFilters(draft);
          dialog.current?.close();
        }}>
          <header><h2 id="sk-news-filter-title">Filtri News</h2>
            <button type="button" onClick={() => dialog.current?.close()} aria-label="Chiudi filtri">×</button></header>
          <fieldset><legend>Regione</legend>
            <button type="button" aria-pressed={!draft.regions.length} onClick={() => setDraft({ ...draft, regions: [] })}>Tutte le regioni</button>
            {[...quickCountries.filter(({ value }) => value), { value: "other", label: "Altre regioni asiatiche" }].map(({ value, label }) => (
              <button key={value} type="button" aria-pressed={draft.regions.includes(value)} onClick={() => toggle("regions", value)}>
                {value === "KR" ? "Corea del Sud" : label}
              </button>
            ))}
          </fieldset>
          {([
            ["section", "Sezione", sections],
            ["period", "Periodo", periods],
            ["genre", "Genere", [["", "Tutti i generi"], ...genres.map(({ value, label }) => [value, label])]],
          ] as const).map(([field, label, options]) => (
            <details key={field}>
              <summary>{label} · {options.find(([value]) => value === draft[field])?.[1]}</summary>
              <fieldset aria-label={label}>{options.map(([value, name]) => (
                <button key={value} type="button" aria-pressed={draft[field] === value}
                  onClick={() => setDraft({ ...draft, [field]: value })}>{name}</button>
              ))}</fieldset>
            </details>
          ))}
          <fieldset className="sk-news-platforms"><legend>Piattaforme in Italia</legend>
            {platformStatus === "loading" && <p role="status">Verifica delle piattaforme…</p>}
            {platformStatus === "error" && <p role="status">Disponibilità in Italia al momento non verificabile.</p>}
            {platformStatus === "ready" && services.map(({ value, label }) => (
              <label key={label}><input type="checkbox" disabled={!value} checked={draft.providers.includes(value)}
                onChange={() => toggle("providers", value)} /> {label}{!value && <small> · non rilevata</small>}</label>
            ))}
          </fieldset>
          <footer>
            <button type="button" onClick={() => setDraft(defaults)}>Azzera filtri</button>
            <button type="submit">Applica filtri</button>
          </footer>
        </form>
      </dialog>
      {useRemote && loading && <p role="status" className="sk-catalog-muted">Caricamento…</p>}
      {useRemote && error && <p role="alert" className="sk-catalog-muted">Impossibile caricare le notizie.</p>}
      {category !== "On Air" && items.length > 0 ? (
        <ul className="sk-news-list">
          {items.map((drama, index) => {
            const kind = drama.category || category;
            const episode = kind === "On Air" && drama.nextEpNum ? `Episodio ${drama.nextEpNum}` : "";
            const release = kind === "On Air" ? drama.nextAirDate : drama.firstAir;
            const date = release && Number.isFinite(Date.parse(release)) ? new Intl.DateTimeFormat("it-IT", { dateStyle: "long", timeZone: "UTC" }).format(new Date(release)) : "";

            const labels: Record<string, string> = {
              Uscite: "Uscita in catalogo", Prossimamente: "Uscita prevista", Cast: "Informazioni sul cast",
              "On Air": "Episodio in onda", Trailer: "Trailer",
            };
            const description = (
              <>
                <span className="sk-news-art">
                  {drama.backdrop || drama.image ? <img src={drama.backdrop || drama.image} alt="" loading="lazy"
                    onError={(event) => { event.currentTarget.hidden = true; }} /> : <SakuraIcon name="drama" />}
                </span>
                <span className="sk-news-copy">
                  <small data-kind={kind}>{labels[kind] ?? kind}</small>
                  <strong>{drama.title}</strong>
                  <span className="sk-news-meta">
                    {drama.country && <span>{drama.country}</span>}
                    {date && <time dateTime={release}>{date}</time>}
                    {episode && <span>{episode}</span>}
                  </span>
                  {drama.castNames?.length ? <span>{drama.castNames.join(" · ")}</span>
                    : drama.localizedOverview && <span className="sk-news-description">{drama.localizedOverview}</span>}
                  <span className="sk-news-source">Fonte · TMDb</span>
                </span>
                <span aria-hidden="true">{kind === "Trailer" ? "▶︎" : "›"}</span>
              </>
            );
            return (
              <li className={index === 0 && category === "Drama" && !filtered && (drama.backdrop || drama.image) ? "sk-news-item sk-news-featured" : "sk-news-item"} key={`${kind}:${drama.movie ? "film" : "serie"}:${drama.id}`}>
                {kind === "Trailer" && drama.trailerKey ? (
                  <a className="sk-news-card" aria-label={`Trailer di ${drama.title}`}
                    href={`https://www.youtube.com/watch?v=${encodeURIComponent(drama.trailerKey)}`} target="_blank" rel="noreferrer">{description}</a>
                ) : drama.movie ? (
                  <a className="sk-news-card" href={`https://www.themoviedb.org/movie/${drama.id}`} target="_blank" rel="noreferrer">{description}</a>
                ) : <button type="button" className="sk-news-card" onClick={() => onOpenDrama(drama)}>{description}</button>}
                {!drama.movie && <div className="sk-news-actions" role="group" aria-label={`Azioni per ${drama.title}`}>
                  <button type="button" className="sk-sec-link" disabled={isSaved(drama.id)}
                    aria-label={isSaved(drama.id) ? "Salvato in Da iniziare" : "Aggiungi a Da iniziare"}
                    onClick={() => onSave(drama)}><SakuraIcon name="lists" />{isSaved(drama.id) ? "Salvato" : "Salva"}</button>
                  <button type="button" className="sk-sec-link" aria-pressed={isFollowed(drama.id)} aria-label="Avvisami sugli episodi"
                    onClick={() => onFollow(drama)}><SakuraIcon name="bell" />{isFollowed(drama.id) ? "Avviso attivo" : "Avvisami"}</button>
                </div>}
              </li>
            );
          })}
        </ul>
      ) : category !== "On Air" && !loading && !error && <p className="sk-catalog-muted" role="status">{useRemote ? "Nessun risultato nelle pagine caricate." : "Nessun aggiornamento disponibile."}</p>}
      {useRemote && (hasMore || error) && <button type="button" className="sk-catalog-button sk-catalog-more" disabled={loading} onClick={() => void load(nextPage)}>{error ? "Riprova" : "Carica altre notizie"}</button>}
      {category === "Uscite" && <button type="button" className="sk-catalog-link" onClick={onOpenCatalog}>Apri il catalogo →</button>}
    </section>
  );
}
