import { useEffect, useRef, useState } from "react";
import type { Drama } from "./App";
import { genres, localDateString, platforms, quickCountries } from "./catalogData";
import type { CatalogPage, NewsCategory, NewsFilters, NewsTitle } from "./catalogData";
import { SakuraIcon } from "./SakuraHome";

const categories = ["Tutte", "Uscite", "Annunci", "Cast", "On Air", "Trailer"] as const;
type Category = NewsCategory;
const defaults: NewsFilters = { regions: [], section: "", period: "", genre: "", provider: "" };
const sections = [
  ["", "Tutte"], ["drama", "Drama"], ["bl", "BL – Boys Love"], ["gl", "GL – Girls Love"],
  ["anime", "Anime"], ["film", "Film"], ["special", "Speciali e miniserie"],
];
const periods = [["", "Tutti i periodi"], ["today", "Oggi"], ["week", "Questa settimana"], ["month", "Questo mese"], ["upcoming", "Prossime uscite"]];


type NewsProps = {
  loadNews: (filters: NewsFilters, category: NewsCategory, page: number, signal: AbortSignal) => Promise<CatalogPage<NewsTitle>>;
  latest: Drama[];
  upcoming: Drama[];
  airing: Drama[];
  trailers: Drama[];
  onOpenDrama: (drama: Drama) => void;
  onOpenCalendar: () => void;
  onOpenCatalog: () => void;
};

export function SakuraNews({ loadNews, latest, upcoming, airing, trailers, onOpenDrama, onOpenCalendar, onOpenCatalog }: NewsProps) {
  const [category, setCategory] = useState<Category>("Tutte");
  const [filters, setFilters] = useState(defaults);
  const [filteredItems, setFilteredItems] = useState<NewsTitle[]>([]);
  const [loading, setLoading] = useState(false);
  const [nextPage, setNextPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState(false);
  const request = useRef<AbortController | null>(null);
  const filtered = filters.regions.length > 0 || !!(filters.section || filters.period || filters.genre || filters.provider);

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
      setFilteredItems((current) => [...new Map([...current, ...data.results].map((item) => [item.id, item])).values()]);
      setHasMore(data.hasMore);
      setNextPage(page + 1);
    } catch {
      if (!controller.signal.aborted) setError(true);
    } finally {
      if (request.current === controller) setLoading(false);
    }
  }

  useEffect(() => {
    if (filtered) void load(1);
    else { setLoading(false); setError(false); }
    return () => request.current?.abort();
  }, [filters, category, filtered]);

  const today = localDateString(new Date());
  const todayShows = airing.filter((drama) => drama.nextAirDate === today);
  const items: NewsTitle[] = filtered ? filteredItems : category === "Uscite" ? latest
    : category === "Annunci" || category === "Cast" ? upcoming
    : category === "On Air" ? todayShows
    : category === "Trailer" ? trailers
    : [];
  const cards = [
    { category: "Uscite", title: "Ultimi debutti in catalogo", art: latest[0]?.backdrop, icon: "drama" },
    { category: "Annunci", title: "Drama in arrivo", art: upcoming[0]?.backdrop, icon: "news" },
    { category: "Cast", title: "Scopri il cast dei prossimi drama", art: upcoming[1]?.backdrop, icon: "profile" },
    { category: "On Air", title: "Gli episodi in uscita oggi", art: todayShows[0]?.backdrop, icon: "bell" },
    { category: "Trailer", title: "Trailer e anteprime", art: trailers[0]?.backdrop, icon: "drama" },
  ] as const;

  const label = category === "On Air" ? "Nessun episodio per oggi nei dati disponibili."
    : category === "Cast" ? "Le schede dei prossimi drama compariranno qui quando disponibili."
    : "Nessuna notizia disponibile per questa categoria.";

  return (
    <section className="sk-news sk-catalog" aria-labelledby="sk-news-title">
      <header className="sk-catalog-heading">
        <SakuraIcon name="news" />
        <div><h1 id="sk-news-title">Sakura News</h1><p>Ultime uscite, anticipazioni e trailer</p></div>
      </header>
      <div className="sk-news-tabs" role="group" aria-label="Categorie di Sakura News">
        {categories.map((name) => (
          <button type="button" key={name} aria-pressed={category === name} onClick={() => setCategory(name)}>{name}</button>
        ))}
      </div>
      <div className="sk-news-filters">
        <details>
          <summary>{filters.regions.length ? `${filters.regions.length} regioni selezionate` : "Tutte le regioni"}</summary>
          <div className="sk-news-region-options">
            <label><input type="checkbox" checked={!filters.regions.length} onChange={(event) => {
              if (event.target.checked) setFilters({ ...filters, regions: [] });
            }} /> Tutte le regioni</label>
            {[...quickCountries.filter(({ value }) => !!value), { value: "other", label: "Altre regioni", icon: "🌐" }].map(({ value, label, icon }) => (
              <label key={value}><input type="checkbox" checked={filters.regions.includes(value)} onChange={(event) =>
                setFilters({ ...filters, regions: event.target.checked ? [...filters.regions, value] : filters.regions.filter((region) => region !== value) })} />
                <span aria-hidden="true">{icon}</span> {label}</label>
            ))}
          </div>
        </details>
        {([
          ["period", "Periodo", periods],
          ["section", "Sezione", sections],
          ["genre", "Genere", [["", "Tutti i generi"], ...genres.map(({ value, label }) => [value, label])]],
          ["provider", "Piattaforma (Italia)", [["", "Tutte le piattaforme"], ...platforms.map(({ value, label }) => [value, label])]],
        ] as const).map(([field, label, options]) => (
          <label key={field}>{label}
            <select aria-label={label} value={filters[field]} onChange={(event) => setFilters({ ...filters, [field]: event.target.value })}>
              {options.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
            </select>
          </label>
        ))}
        {filtered && <button type="button" className="sk-catalog-link" onClick={() => setFilters(defaults)}>Azzera filtri</button>}
      </div>
      {filtered && loading && <p role="status" className="sk-catalog-muted">Caricamento…</p>}
      {filtered && error && <p role="alert" className="sk-catalog-muted">Impossibile caricare le notizie.</p>}
      {category === "Tutte" && !filtered ? (
        <ul className="sk-news-list">
          {cards.map((card) => (
            <li key={card.category}>
              <button type="button" className="sk-news-card" onClick={() => setCategory(card.category)}>
                <span className="sk-news-art">
                  {card.art ? <img src={card.art} alt="" onError={(event) => { event.currentTarget.hidden = true; }} /> : <SakuraIcon name={card.icon} />}
                </span>
                <span className="sk-news-copy"><small>{card.category}</small><strong>{card.title}</strong></span>
                <span aria-hidden="true">›</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <>
          {items.length > 0 ? (
            <ul className="sk-news-list">
              {items.map((drama) => {
                const episode = category === "On Air" && drama.nextEpNum ? `Episodio ${drama.nextEpNum}` : "";
                const release = drama.nextAirDate || drama.firstAir;
                const date = release ? new Intl.DateTimeFormat("it-IT", { dateStyle: "long", timeZone: "UTC" }).format(new Date(release)) : "";
                const caption = episode || date;
                const description = (
                  <>
                    <span className="sk-news-art">
                      {drama.backdrop || drama.image ? <img src={drama.backdrop || drama.image} alt="" loading="lazy"
                        onError={(event) => { event.currentTarget.hidden = true; }} /> : <SakuraIcon name="drama" />}
                    </span>
                    <span className="sk-news-copy">
                      <small>{category}</small>
                      <strong>{drama.title}</strong>
                      {drama.country && <span>{drama.country}</span>}
                      {caption && <span>{caption}</span>}
                    </span>
                    <span aria-hidden="true">{category === "Trailer" ? "▶︎" : "›"}</span>
                  </>
                );
                return (
                  <li key={drama.id}>
                    {category === "Trailer" && drama.trailerKey ? (
                      <a className="sk-news-card" aria-label={`Trailer di ${drama.title}`}
                        href={`https://www.youtube.com/watch?v=${encodeURIComponent(drama.trailerKey)}`} target="_blank" rel="noreferrer">{description}</a>
                    ) : drama.movie ? (
                      <a className="sk-news-card" href={`https://www.themoviedb.org/movie/${drama.id}`} target="_blank" rel="noreferrer">{description}</a>
                    ) : <button type="button" className="sk-news-card" onClick={() => onOpenDrama(drama)}>{description}</button>}
                  </li>
                );
              })}
            </ul>
          ) : !loading && !error && <p className="sk-catalog-muted" role="status">{filtered ? "Nessun risultato nelle pagine caricate." : label}</p>}
          {filtered && (hasMore || error) && <button type="button" className="sk-catalog-button sk-catalog-more" disabled={loading} onClick={() => void load(nextPage)}>{error ? "Riprova" : "Carica altre notizie"}</button>}
          {category === "On Air" && <button type="button" className="sk-catalog-link" onClick={onOpenCalendar}>Apri il calendario →</button>}
          {category === "Uscite" && <button type="button" className="sk-catalog-link" onClick={onOpenCatalog}>Apri il catalogo →</button>}
        </>
      )}
    </section>
  );
}
