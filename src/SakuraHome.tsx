import { sakuraDay, sakuraPicks, providerDisplayNames } from "./recommendationRules";
import { WatchProgress } from "./WatchProgress";
import type { ProgressItem } from "./WatchProgress";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { Drama } from "./appTypes";
import "./SakuraHome.css";

const ICON_PATHS = {
  feather: "M3 22 17 8M6 19C5 10 13 3 22 2c-1 6-3 9-6 11h-4l2 2c-2 2-5 3-8 4Z",
  sliders: "M2 6h4m4 0h12M2 17h12m4 0h4M10 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0M18 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
  comment: "M21 11a9 9 0 1 0-16 6l-1 5 5-2a9 9 0 0 0 12-9Z",
  bookmark: "M5 3h14v19l-7-5-7 5Z",
  share: "M12 15V2m-5 5 5-5 5 5M4 12v9h16v-9",
  home: "M3 11 12 3l9 8M5 10v11h5v-6h4v6h5V10",
  drama: "M3 10h18v11H3zM3 10 2 6l17-4 1 4-17 4M7 5l3 3m4-5 3 3M10 13l5 2.5L10 18z",
  ost: "M9 17V5l12-3v12M9 8l12-3M9 17c0 1.7-1.6 3-3.5 3S2 19.2 2 18s1.6-2.5 3.5-2.5S9 15.8 9 17Zm12-3c0 1.7-1.6 3-3.5 3S14 16.2 14 15s1.6-2.5 3.5-2.5 3.5.3 3.5 1.5Z",
  community: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
  lists: "M20.8 4.7a5.6 5.6 0 0 0-7.9 0l-.9.9-.9-.9a5.6 5.6 0 0 0-7.9 7.9l.9.9L12 21l7.9-7.5.9-.9a5.6 5.6 0 0 0 0-7.9Z",
  profile: "M3 21v-1a6 6 0 0 1 6-6h6a6 6 0 0 1 6 6v1zM16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6",
  bell: "M18 8a6 6 0 0 0-12 0c0 7-3 7-3 10h18c0-3-3-3-3-10m-8 13a2 2 0 0 0 4 0",
  news: "M5 3h14v18H5zM8 7h8M8 11h8m-8 4h8m-8 3h5",
  filter: "M4 5h16M7 10h10m-7 5h4m-2 0v5",
  play: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM10 8l6 4-6 4z",
  heart: "M20.8 4.7a5.6 5.6 0 0 0-7.9 0l-.9.9-.9-.9a5.6 5.6 0 0 0-7.9 7.9l.9.9L12 21l7.9-7.5.9-.9a5.6 5.6 0 0 0 0-7.9Z",
  mail: "M3 5h18v14H3zM3 6l9 7 9-7",
  done: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM7 12l3 3 6-7",
  more: "M5 12h.1m6.9 0h.1m6.9 0h.1",
};

export function SakuraIcon({ name }: { name: keyof typeof ICON_PATHS }) {
  if (name === "lists") return <span aria-hidden="true">🌸</span>;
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

export function SakuraMasthead({ onSearch, onReminders, unreadReminders, home = false }: {
  onSearch: () => void;
  onReminders: () => void;
  unreadReminders: number;
  home?: boolean;
}) {
  const Brand = home ? "h1" : "div";
  return (
    <header className="sk-home-header">
      <Brand className="sk-home-logo"><SakuraFlower /><span>Sakura<small>Universe</small></span></Brand>
      <div className="sk-home-tools">
        <button type="button" onClick={onSearch} aria-label="Cerca drama e attori"><SakuraIcon name="search" /></button>
        <button type="button" className="sk-reminder-bell" onClick={onReminders}
          aria-label={unreadReminders === 1 ? "Promemoria, un nuovo avviso" : unreadReminders > 1 ? `Promemoria, ${unreadReminders} nuovi avvisi` : "Promemoria"}>
          <SakuraIcon name="bell" />
          {unreadReminders > 0 && <span className="sk-community-unread" aria-hidden="true" />}
        </button>
      </div>
    </header>
  );
}

type SakuraHomeProps = {
  dramas: Drama[];
  progress: ProgressItem[];
  loadProviders: (id: number, signal: AbortSignal) => Promise<string[]>;
  onWatch: () => void;
  onMark: (drama: Drama, episode: number) => void;
  loading: boolean;
  onCatalog: () => void;
  onOpenDrama: (drama: Drama) => void;
  children?: ReactNode;
};

export function SakuraHome({ dramas, progress, loadProviders, onWatch, onMark, loading,
  onCatalog, onOpenDrama, children }: SakuraHomeProps) {
  const [providerNames, setProviderNames] = useState<Record<number, string[]>>({});
  const rail = useRef<HTMLUListElement>(null);
  const [day, setDay] = useState(() => sakuraDay());
  useEffect(() => {
    const refresh = () => setDay(sakuraDay());
    const timer = window.setInterval(refresh, 60000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  const picks = useMemo(() => sakuraPicks(dramas, day), [dramas, day]);

  useEffect(() => {
    const controller = new AbortController();
    for (const drama of picks) {
      void loadProviders(drama.id, controller.signal).then((names) => {
        if (!controller.signal.aborted) setProviderNames((previous) => ({ ...previous, [drama.id]: providerDisplayNames(names) }));
      }).catch(() => {});
    }
    return () => controller.abort();
  }, [picks, loadProviders]);


  return (
    <div className="sk-home">
      <section className="sk-home-shelf sk-home-recommendations" aria-labelledby="sk-home-picks">
        <header className="sk-home-shelf-head">
          <h2 id="sk-home-picks">Consigliati da Sakura</h2>
          {!!picks.length && <button type="button" onClick={onCatalog}>Vedi tutte</button>}
        </header>
        {picks.length ? <>
          <ul id="sk-home-picks-list" ref={rail}
            className="sk-home-picks-grid"
>
            {picks.map((drama) => (
              <li key={drama.id}>
                <button type="button" className="sk-home-poster" aria-label={drama.title} onClick={() => onOpenDrama(drama)}>
                  {(drama.image || drama.backdrop) && <img src={drama.image || drama.backdrop} alt="" loading="lazy"
                    decoding="async" onError={(event) => { event.currentTarget.hidden = true; }} />}
                </button>
                <small className="sk-home-pick-meta">{[
                  drama.firstAir?.slice(0, 4),
                  drama.score ? `★ ${drama.score}` : "",
                ].filter(Boolean).join(" · ")}</small>
                <small className="sk-home-provider">{providerNames[drama.id]?.[0]}</small>
              </li>
            ))}
          </ul>
        </> : <p className="sk-home-empty">{loading ? "Caricamento dei titoli…" : "Nessun titolo in evidenza al momento."}</p>}
      </section>
      {children}
      {progress.length > 0 && <section className="sk-home-shelf sk-home-personal" aria-labelledby="sk-home-continue">
        <header className="sk-home-shelf-head"><h2 id="sk-home-continue">Continua a guardare</h2>
          <button type="button" onClick={onWatch}>Da vedere →</button>
        </header>
        <WatchProgress items={progress.slice(0, 3)} onOpen={onOpenDrama} onMark={onMark} />
      </section>}
    </div>
  );
}
