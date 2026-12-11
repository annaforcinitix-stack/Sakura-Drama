import { useEffect, useState } from "react";
import type { Drama } from "./App";
import "./SakuraHome.css";

const SOUNDTRACKS = [
  { drama: "Lovely Runner", song: "Sudden Shower — ECLIPSE", query: "Lovely Runner Sudden Shower ECLIPSE OST" },
  { drama: "Goblin", song: "Stay With Me — Chanyeol & Punch", query: "Goblin Stay With Me Chanyeol Punch OST" },
  { drama: "Queen of Tears", song: "Love You With All My Heart — Crush", query: "Queen of Tears Love You With All My Heart Crush OST" },
  { drama: "Crash Landing on You", song: "Here I Am Again — Baek Yerin", query: "Crash Landing on You Here I Am Again Baek Yerin OST" },
  { drama: "Descendants of the Sun", song: "Always — Yoon Mirae", query: "Descendants of the Sun Always Yoon Mirae OST" },
  { drama: "True Beauty", song: "Starlight — Chani (SF9)", query: "True Beauty Starlight Chani OST" },
];

const ICON_PATHS = {
  home: "M3 11 12 3l9 8M5 10v11h5v-6h4v6h5V10",
  drama: "M3 10h18v11H3zM3 10 2 6l17-4 1 4-17 4M7 5l3 3m4-5 3 3M10 13l5 2.5L10 18z",
  ost: "M9 17V5l12-3v12M9 8l12-3M9 17c0 1.7-1.6 3-3.5 3S2 19.2 2 18s1.6-2.5 3.5-2.5S9 15.8 9 17Zm12-3c0 1.7-1.6 3-3.5 3S14 16.2 14 15s1.6-2.5 3.5-2.5 3.5.3 3.5 1.5Z",
  community: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
  lists: "M6 3h12v18l-6-4-6 4z",
  profile: "M3 21v-1a6 6 0 0 1 6-6h6a6 6 0 0 1 6 6v1zM16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6",
  bell: "M18 8a6 6 0 0 0-12 0c0 7-3 7-3 10h18c0-3-3-3-3-10m-8 13a2 2 0 0 0 4 0",
  news: "M5 3h14v18H5zM8 7h8M8 11h8m-8 4h8m-8 3h5",
  filter: "M4 5h16M7 10h10m-7 5h4m-2 0v5",
  more: "M5 12h.1m6.9 0h.1m6.9 0h.1",
};

export function SakuraIcon({ name }: { name: keyof typeof ICON_PATHS }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={name === "more" ? 3.8 : 1.8}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}

export function SakuraFlower() {
  return <img className="sk-sakura-flower" src="/sakura-blossom.svg" alt="" />;
}

export function SakuraMasthead({ avatar, onSearch, onCalendar, onProfile, home = false }: {
  avatar: string;
  onSearch: () => void;
  onCalendar: () => void;
  onProfile: () => void;
  home?: boolean;
}) {
  const Brand = home ? "h1" : "div";
  return (
    <header className={home ? "sk-home-header" : "sk-home-header sk-catalog-masthead"}>
      <Brand className="sk-home-logo"><SakuraFlower /><span>Sakura<small>Universe</small></span></Brand>
      <div className="sk-home-tools">
        <button type="button" onClick={onSearch} aria-label="Cerca drama, anime e attori"><SakuraIcon name="search" /></button>
        <button type="button" onClick={onCalendar} aria-label="Calendario On Air"><SakuraIcon name="bell" /></button>
        <button type="button" className="sk-home-profile" onClick={onProfile} aria-label="Profilo">
          {avatar ? <img src={avatar} alt="" /> : <SakuraIcon name="profile" />}
        </button>
      </div>
    </header>
  );
}

type Shortcut = "Home" | "Discover" | "Ost" | "Community" | "Lists" | "Profile";

const SHORTCUTS: { page: Shortcut; title: string; icon: keyof typeof ICON_PATHS }[] = [
  { page: "Home", title: "Home", icon: "home" },
  { page: "Discover", title: "Drama", icon: "drama" },
  { page: "Ost", title: "OST", icon: "ost" },
  { page: "Community", title: "Community", icon: "community" },
  { page: "Lists", title: "Le mie liste", icon: "lists" },
  { page: "Profile", title: "Profilo", icon: "profile" },
];

export function SoundtrackCards({ preview = false }: { preview?: boolean }) {
  return (
    <ul className={preview ? "sk-home-rail sk-ost-rail" : "sk-ost-grid"}>
      {SOUNDTRACKS.map((ost, index) => (
        <li key={ost.query}>
          <a className="sk-ost-card" href={`https://www.youtube.com/results?search_query=${encodeURIComponent(ost.query)}`} target="_blank" rel="noreferrer">
            <img src={`/sakura-ost/track-${index + 1}.webp`} alt="" loading="lazy" />
            <span className="sk-home-card-caption">
              <strong>{ost.drama}</strong>
              <span>{ost.song}</span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

type SakuraHomeProps = {
  dramas: Drama[];
  avatar: string;
  loading: boolean;
  onNavigate: (page: Shortcut | "Calendar" | "News") => void;
  onSearch: () => void;
  onOpenDrama: (drama: Drama) => void;
};

export function SakuraHome({ dramas, avatar, loading, onNavigate, onSearch, onOpenDrama }: SakuraHomeProps) {
  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const slideCount = Math.min(dramas.length, 6);
  const activeSlide = slide % Math.max(slideCount, 1);
  const featured = dramas[activeSlide];

  useEffect(() => {
    if (paused || slideCount < 2) return;

    const timer = window.setInterval(() => {
      setSlide((current) => (current + 1) % slideCount);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [paused, slideCount, slide]);

  return (
    <div className="sk-home">
      <section className="sk-home-banner" aria-label="Drama in evidenza">
        {featured && (
          <img className="sk-home-backdrop" key={featured.id} src={featured.backdrop || featured.image} alt="" fetchPriority="high"
            onError={(event) => { event.currentTarget.hidden = true; }} />
        )}
        <SakuraMasthead home avatar={avatar} onSearch={onSearch}
          onCalendar={() => onNavigate("Calendar")} onProfile={() => onNavigate("Profile")} />
        <div className="sk-home-feature" aria-live={paused ? "polite" : "off"}>
          {featured ? (
            <>
              <span className="sk-home-feature-label">★ In evidenza</span>
              <h2>{featured.title}</h2>
              <p>{featured.score && <span>★ {featured.score} · </span>}{featured.country}</p>
              <button type="button" className="sk-home-play" onClick={() => onOpenDrama(featured)}>
                <span aria-hidden="true">▶︎</span> Guarda ora
              </button>
            </>
          ) : (
            <>
              <h2>Scopri i drama</h2>
              {loading && <p role="status">Caricamento dei titoli…</p>}
              <button type="button" className="sk-home-play" onClick={() => onNavigate("Discover")}>Apri il catalogo</button>
            </>
          )}
        </div>
        {slideCount > 1 && (
          <div className="sk-home-slides" aria-label="Controlli del banner">
            {dramas.slice(0, slideCount).map((drama, index) => (
              <button type="button" key={drama.id} className="sk-home-slide"
                aria-label={`Mostra ${drama.title}`} aria-pressed={index === activeSlide} onClick={() => setSlide(index)} />
            ))}
            <button type="button" className="sk-home-pause" aria-label={paused ? "Avvia il banner" : "Pausa il banner"}
              onClick={() => setPaused((current) => !current)}>{paused ? "▶︎" : "Ⅱ"}</button>
          </div>
        )}
      </section>

      <nav className="sk-home-shortcuts" aria-label="Accessi rapidi">
        {SHORTCUTS.map(({ page, title, icon }) => (
          <button type="button" key={page} aria-current={page === "Home" ? "page" : undefined} onClick={() => onNavigate(page)}>
            <SakuraIcon name={icon} />
            <span>{title}</span>
          </button>
        ))}
      </nav>

      <button type="button" className="sk-home-news" onClick={() => onNavigate("News")}>
        <SakuraIcon name="news" />
        <span><strong>Sakura News</strong><small>Novità, uscite e anticipazioni</small></span>
        <span aria-hidden="true">›</span>
      </button>

      <section className="sk-home-shelf" aria-labelledby="sk-home-picks">
        <header className="sk-home-shelf-head">
          <h2 id="sk-home-picks">Da non perdere</h2>
          <button type="button" onClick={() => onNavigate("Discover")}>Vedi tutti <span aria-hidden="true">→</span></button>
        </header>
        {dramas.length > 0 ? (
          <ul className="sk-home-rail sk-drama-rail">
            {dramas.map((drama) => (
              <li key={drama.id}>
                <button type="button" className="sk-home-poster" onClick={() => onOpenDrama(drama)}>
                  <img src={drama.image} alt="" loading="lazy" onError={(event) => { event.currentTarget.hidden = true; }} />
                  <span className="sk-home-card-caption">{drama.title}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : <p className="sk-home-empty">{loading ? "Caricamento del catalogo…" : "Titoli in evidenza al momento non disponibili."}</p>}
      </section>

      <section className="sk-home-shelf" aria-labelledby="sk-home-soundtracks">
        <header className="sk-home-shelf-head">
          <h2 id="sk-home-soundtracks">Colonne sonore da ascoltare</h2>
          <button type="button" onClick={() => onNavigate("Ost")}>Vedi tutte <span aria-hidden="true">→</span></button>
        </header>
        <SoundtrackCards preview />
      </section>
    </div>
  );
}
