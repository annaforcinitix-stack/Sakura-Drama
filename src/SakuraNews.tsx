import { useState } from "react";
import type { Drama } from "./App";
import { localDateString } from "./catalogData";
import { SakuraIcon } from "./SakuraHome";

const categories = ["Tutte", "Uscite", "Annunci", "Cast", "On Air", "Trailer"] as const;
type Category = typeof categories[number];

type NewsProps = {
  latest: Drama[];
  upcoming: Drama[];
  airing: Drama[];
  trailers: Drama[];
  onOpenDrama: (drama: Drama) => void;
  onOpenCalendar: () => void;
  onOpenCatalog: () => void;
};

export function SakuraNews({ latest, upcoming, airing, trailers, onOpenDrama, onOpenCalendar, onOpenCatalog }: NewsProps) {
  const [category, setCategory] = useState<Category>("Tutte");
  const today = localDateString(new Date());
  const todayShows = airing.filter((drama) => drama.nextAirDate === today);
  const items = category === "Uscite" ? latest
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
      {category === "Tutte" ? (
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
                const date = drama.firstAir ? new Intl.DateTimeFormat("it-IT", { dateStyle: "long", timeZone: "UTC" }).format(new Date(drama.firstAir)) : "";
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
                    ) : <button type="button" className="sk-news-card" onClick={() => onOpenDrama(drama)}>{description}</button>}
                  </li>
                );
              })}
            </ul>
          ) : <p className="sk-catalog-muted" role="status">{label}</p>}
          {category === "On Air" && <button type="button" className="sk-catalog-link" onClick={onOpenCalendar}>Apri il calendario →</button>}
          {category === "Uscite" && <button type="button" className="sk-catalog-link" onClick={onOpenCatalog}>Apri il catalogo →</button>}
        </>
      )}
    </section>
  );
}
