import { useEffect, useRef, useState } from "react";
import type { Drama } from "./appTypes";
import { genres, localDateString, quickCountries } from "./catalogData";
import type { CatalogOption, CatalogPage, NewsCategory, NewsFilters, NewsTitle } from "./catalogData";
import { SakuraIcon } from "./SakuraHome";
import { dailyOrder } from "./recommendationRules";

const categories = [
  ["Uscite", "Appena usciti"],
  ["Annunci", "In arrivo"],
  ["On Air", "Calendario"],
] as const;
export type NewsView = typeof categories[number][0];
const releaseDate = new Intl.DateTimeFormat("it-IT", { dateStyle: "long", timeZone: "UTC" });
const defaults: NewsFilters = { regions: [], section: "", period: "", genre: "", providers: [] };
const sections = [
  ["", "Tutte"], ["drama", "Drama"], ["bl", "BL – Boys Love"], ["gl", "GL – Girls Love"],
  ["film", "Film"], ["special", "Speciali e miniserie"],
];
const periods = [["", "Tutti i periodi"], ["today", "Oggi"], ["week", "Questa settimana"], ["month", "Questo mese"]];


type NewsProps = {
  loadNews: (filters: NewsFilters, category: NewsCategory, page: number, signal: AbortSignal) => Promise<CatalogPage<NewsTitle>>;
  loadPlatforms: (signal: AbortSignal) => Promise<CatalogOption[]>;
  latest: Drama[];
  upcoming: Drama[];
  onOpenDrama: (drama: Drama) => void;
  category: NewsView;
  onCategory: (category: NewsView) => void;
};

export function SakuraNews({ loadNews, loadPlatforms, latest, upcoming, onOpenDrama, category, onCategory }: NewsProps) {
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

  const useRemote = filtered && category !== "On Air";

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
      const data = await loadNews(filters, category, page, controller.signal);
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
  const allItems: NewsTitle[] = useRemote ? filteredItems : category === "Annunci" ? upcoming : latest;
  const recentFrom = localDateString(new Date(Date.now() - 60 * 86400000));
  const released = allItems.filter(({ firstAir }) => !!firstAir && firstAir <= today);
  const recent = released.filter(({ firstAir }) => !!firstAir && firstAir >= recentFrom);
  const items = category === "Annunci"
    ? allItems.filter(({ firstAir }) => !firstAir || firstAir > today)
      .sort((a, b) => (a.firstAir || "9999").localeCompare(b.firstAir || "9999"))
    : dailyOrder(recent.length >= 6 ? recent : released);
  const groups = new Map<string, NewsTitle[]>();
  for (const item of items) {
    const date = category === "Annunci" ? item.firstAir || "" : "";
    const titles = groups.get(date);
    if (titles) titles.push(item);
    else groups.set(date, [item]);
  }
  const appliedCount = [filters.regions.length, filters.section, filters.period, filters.genre, filters.providers.length].filter(Boolean).length;

  function toggle(field: "regions" | "providers", value: string) {
    setDraft((current) => ({ ...current, [field]: current[field].includes(value)
      ? current[field].filter((item) => item !== value) : [...current[field], value] }));
  }

  return (
    <section className="sk-news sk-catalog" aria-labelledby="sk-news-title">
      <header className="sk-catalog-heading">
        <SakuraIcon name="news" />
        <div><h1 id="sk-news-title">Sakura News</h1><p>Debutti e nuovi episodi</p></div>
        {category !== "On Air" && <button type="button" className="sk-news-filter-trigger" aria-haspopup="dialog" onClick={() => {
          setDraft(filters);
          setFiltersOpen(true);
          dialog.current?.showModal();
        }}>Filtri{appliedCount ? ` (${appliedCount})` : ""}</button>}
      </header>
      <div className="sk-news-tabs" role="group" aria-label="Categorie di Sakura News">
        {categories.map(([name, label]) => (
          <button type="button" key={name} aria-pressed={category === name} onClick={() => onCategory(name)}>{label}</button>
        ))}
      </div>
      <dialog ref={dialog} className="sk-catalog-select-panel sk-catalog-filter-sheet sk-news-filter-panel" aria-labelledby="sk-news-filter-title"
        onClose={() => setFiltersOpen(false)}>
        <form className="sk-catalog-filter-form" onSubmit={(event) => {
          event.preventDefault();
          setFilters(draft);
          dialog.current?.close();
        }}>
          <header className="sk-catalog-filter-header"><h2 id="sk-news-filter-title">Filtri News</h2>
            <button type="button" className="sk-catalog-close-filter" onClick={() => dialog.current?.close()} aria-label="Chiudi filtri">×</button></header>
          <div className="sk-catalog-filter-body sk-news-filter-body">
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
          </div>
          <footer className="sk-catalog-filter-actions">
            <button type="button" onClick={() => setDraft(defaults)}>Azzera</button>
            <button type="submit">Mostra risultati</button>
          </footer>
        </form>
      </dialog>
      {useRemote && loading && <p role="status" className="sk-catalog-muted">Caricamento…</p>}
      {useRemote && error && <p role="alert" className="sk-catalog-muted">Impossibile caricare le notizie.</p>}
      {category !== "On Air" && items.length > 0 ? (
        <>
          {category === "Annunci" && <p className="sk-catalog-muted">Date del debutto originale</p>}
          {[...groups].map(([date, titles]) => <section key={date} className="sk-news-release-group"
            aria-label={date ? releaseDate.format(new Date(date)) : category === "Annunci" ? "Data da annunciare" : "Appena usciti"}>
            {category === "Annunci" && <h2>{date ? <time dateTime={date}>{releaseDate.format(new Date(date))}</time> : "Data da annunciare"}</h2>}
            <ul className={category === "Annunci" ? "sk-news-list sk-news-list-upcoming" : "sk-news-list"}>
              {titles.map((drama) => {
                const artwork = drama.image || drama.backdrop;
                const description = <>
                  <span className="sk-news-art">
                    {artwork ? <img src={artwork} alt="" loading="lazy"
                      onError={(event) => { event.currentTarget.hidden = true; }} /> : <SakuraIcon name="drama" />}
                  </span>
                  <span className="sk-news-copy">
                    <strong>{drama.title}</strong>
                    <span className="sk-news-meta">
                      {drama.country && <span>{drama.country}</span>}
                      {category === "Uscite" && drama.firstAir &&
                        <time dateTime={drama.firstAir}>{releaseDate.format(new Date(drama.firstAir))}</time>}
                    </span>
                  </span>
                </>;
                return <li className="sk-news-item" key={`${drama.movie ? "film" : "serie"}:${drama.id}`}>
                  {drama.movie ? (
                    <a className="sk-news-card" href={`https://www.themoviedb.org/movie/${drama.id}`} target="_blank" rel="noreferrer">{description}</a>
                  ) : <button type="button" className="sk-news-card" onClick={() => onOpenDrama(drama)}>{description}</button>}
                </li>;
              })}
            </ul>
          </section>)}
          <p className="sk-catalog-muted">Fonte · TMDb</p>
        </>
      ) : category !== "On Air" && !loading && !error && <p className="sk-catalog-muted" role="status">{useRemote ? "Nessun risultato nelle pagine caricate." : "Nessun aggiornamento disponibile."}</p>}
      {useRemote && (hasMore || error) && <button type="button" className="sk-catalog-button sk-catalog-more" disabled={loading} onClick={() => void load(nextPage)}>{error ? "Riprova" : "Carica altre notizie"}</button>}
    </section>
  );
}
