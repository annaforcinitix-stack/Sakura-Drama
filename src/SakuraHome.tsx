import { dramaTags, isReleasedAsianDrama, localDateString } from "./catalogData";
import { dailyIndex, providerDisplayNames, weightedRating } from "./recommendationRules";
import { WatchProgress } from "./WatchProgress";
import type { ProgressItem } from "./WatchProgress";
import { DramaPicker } from "./DramaPicker";
import type { EditorialPick } from "./DramaPicker";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { Drama } from "./appTypes";
import "./SakuraHome.css";

const ICON_PATHS = {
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

const editorial = [
  { id: 230923, moods: ["romance", "comedy"], reason: "Un romance con viaggi nel tempo e seconde possibilità." },
  { id: 219246, moods: ["romance", "moving"], reason: "Una storia di famiglia e amore sull’isola di Jeju." },
  { id: 279388, moods: ["romance", "moving"], reason: "Un drama cinese in costume tra guerra e identità segrete." },
  { id: 132925, moods: ["romance", "moving"], reason: "Un amore di corte tra sentimento e dovere." },
] as const;

type SakuraHomeProps = {
  dramas: Drama[];
  progress: ProgressItem[];
  saved: Drama[];
  actorWorks: { drama: Drama; actor: string }[];
  excludedIds: ReadonlySet<number>;
  loadEditorial: (id: number, signal: AbortSignal) => Promise<Drama | null>;
  loadMood: (genre: string, signal: AbortSignal) => Promise<Drama[]>;
  loadProviders: (id: number, signal: AbortSignal) => Promise<string[]>;
  onSave: (drama: Drama) => void;
  onWatch: () => void;
  onMark: (drama: Drama, episode: number) => void;
  loading: boolean;
  onCatalog: () => void;
  onOpenDrama: (drama: Drama) => void;
  picksOnly?: boolean;
  children?: ReactNode;
};

export function SakuraHome({ dramas, progress, saved, actorWorks, excludedIds, loadEditorial, loadMood, loadProviders,
  onSave, onWatch, onMark, loading, onCatalog, onOpenDrama, picksOnly, children }: SakuraHomeProps) {
  const [selection, setSelection] = useState<EditorialPick[]>([]);
  const [providerNames, setProviderNames] = useState<Record<number, string[]>>({});
  const [showAll, setShowAll] = useState(false);
  const [position, setPosition] = useState(0);
  const rail = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const controller = new AbortController();
    void Promise.allSettled(editorial.map(async ({ id, moods, reason }) => ({
      drama: await loadEditorial(id, controller.signal), moods, reason,
    }))).then((results) => {
      if (!controller.signal.aborted) setSelection(results.flatMap((result) =>
        result.status === "fulfilled" && result.value.drama ? [{ ...result.value, drama: result.value.drama }] : []));
    });
    return () => controller.abort();
  }, [loadEditorial]);
  const today = localDateString(new Date());
  const available = useMemo(() => dramas.filter((drama) => isReleasedAsianDrama(drama, today)), [dramas, today]);
  const progressIds = useMemo(() => new Set(progress.map(({ drama }) => drama.id)), [progress]);
  const cataloguePicks = useMemo<EditorialPick[]>(() => {
    const curatedIds = new Set(selection.map(({ drama }) => drama.id));
    return available.filter(({ id }) => !curatedIds.has(id))
      .sort((a, b) => weightedRating(Number(b.score || 0), b.voteCount || 0) + Math.log10((b.popularity || 0) + 1) -
        (weightedRating(Number(a.score || 0), a.voteCount || 0) + Math.log10((a.popularity || 0) + 1)))
      .map((drama) => {
        const tags = dramaTags(drama.genreIds, drama.keywordNames).slice(0, 2);
        return { drama, moods: [], reason: tags.join(" · ") };
      });
  }, [available, selection]);
  const spotlightCandidates = useMemo(() => {
    const unique = new Map<number, EditorialPick>();
    for (const item of [...selection, ...cataloguePicks]) {
      if (item.drama.backdrop && !excludedIds.has(item.drama.id) && !progressIds.has(item.drama.id)) {
        unique.set(item.drama.id, item);
      }
    }
    return [...unique.values()].sort((a, b) => a.drama.id - b.drama.id);
  }, [cataloguePicks, excludedIds, progressIds, selection]);
  const [spotlightId, setSpotlightId] = useState<number>();
  useEffect(() => {
    if (loading || !spotlightCandidates.length) return;
    const key = "sakura:spotlight-history";
    let history: { date: string; id: number }[] = [];
    try {
      const parsed: unknown = JSON.parse(localStorage.getItem(key) || "[]");
      if (Array.isArray(parsed)) history = parsed.filter((item): item is { date: string; id: number } =>
        !!item && typeof item === "object" && typeof item.date === "string" && typeof item.id === "number");
    } catch { /* Spotlight still rotates deterministically without storage. */ }
    const todays = history.find(({ date }) => date === today);
    if (todays && spotlightCandidates.some(({ drama }) => drama.id === todays.id)) {
      setSpotlightId(todays.id);
      return;
    }
    const recentIds = new Set(history.filter(({ date }) => date < today).slice(-7).map(({ id }) => id));
    const start = dailyIndex(today, spotlightCandidates.length, "sakura-spotlight");
    const chosen = Array.from({ length: spotlightCandidates.length }, (_, offset) =>
      spotlightCandidates[(start + offset) % spotlightCandidates.length])
      .find(({ drama }) => !recentIds.has(drama.id)) || spotlightCandidates[start];
    setSpotlightId(chosen.drama.id);
    try {
      localStorage.setItem(key, JSON.stringify([...history.filter(({ date }) => date !== today), { date: today, id: chosen.drama.id }].slice(-14)));
    } catch { /* Ignore unavailable storage. */ }
  }, [loading, spotlightCandidates, today]);
  const spotlight = spotlightCandidates.find(({ drama }) => drama.id === spotlightId) ||
    spotlightCandidates[dailyIndex(today, spotlightCandidates.length, "sakura-spotlight")];
  const picks = useMemo(() => {
    const pool = [...selection, ...cataloguePicks]
      .filter(({ drama }) => (picksOnly || drama.id !== spotlight?.drama.id) && !excludedIds.has(drama.id) && !progressIds.has(drama.id));
    if (pool.length <= 6) return pool;
    const start = dailyIndex(today, Math.min(pool.length, 12), "sakura-picks");
    const rotated = Array.from({ length: pool.length }, (_, offset) => pool[(start + offset) % pool.length]);
    const isKorean = (item: EditorialPick) => /corea|KR/i.test(item.drama.country);
    const isChinese = (item: EditorialPick) => /cina|CN/i.test(item.drama.country);
    const chosen: EditorialPick[] = [];
    const take = (list: EditorialPick[], count: number) => {
      for (const item of list) {
        if (chosen.length >= 6 || count <= 0) break;
        if (!chosen.includes(item)) { chosen.push(item); count -= 1; }
      }
    };
    take(rotated.filter(isKorean), 4);
    take(rotated.filter(isChinese), 2);
    take(rotated.filter((item) => !isChinese(item)), 6);
    take(rotated, 6);
    return chosen.slice(0, 6);
  }, [cataloguePicks, excludedIds, picksOnly, progressIds, selection, spotlight?.drama.id, today]);

  useEffect(() => {
    const controller = new AbortController();
    for (const { drama } of picks) {
      void loadProviders(drama.id, controller.signal).then((names) => {
        if (!controller.signal.aborted) setProviderNames((previous) => ({ ...previous, [drama.id]: providerDisplayNames(names) }));
      }).catch(() => {});
    }
    return () => controller.abort();
  }, [picks, loadProviders]);


  return (
    <div className="sk-home">
      {!picksOnly && spotlight?.drama.backdrop && <section className="sk-home-spotlight" aria-labelledby="sk-spotlight-title">
        <img src={spotlight.drama.backdrop} alt="" decoding="async" fetchPriority="high"
          onError={(event) => { event.currentTarget.hidden = true; }} />
        <div>
          <small>In evidenza</small>
          <h2 id="sk-spotlight-title">{spotlight.drama.title}</h2>
          {spotlight.reason && <p>{spotlight.reason}</p>}
          <button type="button" className="sk-add-pill" onClick={() => onOpenDrama(spotlight.drama)}>Scopri il drama</button>
        </div>
      </section>}


      <section className="sk-home-shelf" aria-labelledby="sk-home-picks">
        <header className="sk-home-shelf-head">
          <h2 id="sk-home-picks">Scelte Sakura</h2>
          {!!picks.length && <button type="button" aria-expanded={showAll} aria-controls="sk-home-picks-list"
            onClick={() => { setShowAll(!showAll); setPosition(0); rail.current?.scrollTo(0, 0); }}>
            {showAll ? "Mostra carosello" : "Vedi tutte"}
          </button>}
        </header>
        <div className="sk-home-picker-row">
          <DramaPicker saved={saved} progress={progress} selection={selection} actorWorks={actorWorks} excludedIds={excludedIds} spotlightId={picksOnly ? undefined : spotlight?.drama.id}
            loadMood={loadMood} loadProviders={loadProviders} onOpen={onOpenDrama} onSave={onSave} />
        </div>
        {picks.length ? <>
          <ul id="sk-home-picks-list" ref={rail}
            className={showAll ? "sk-home-picks-grid" : "sk-home-rail sk-drama-rail sk-home-picks"}
            onScroll={(event) => {
              const { scrollLeft, scrollWidth, clientWidth } = event.currentTarget;
              const range = scrollWidth - clientWidth;
              setPosition(range > 0 ? Math.round(scrollLeft / range * (picks.length - 1)) : 0);
            }}>
            {picks.map(({ drama, reason }) => (
              <li key={drama.id}>
                <button type="button" className="sk-home-poster" onClick={() => onOpenDrama(drama)}>
                  {(drama.image || drama.backdrop) && <img src={drama.image || drama.backdrop} alt="" loading="lazy"
                    decoding="async" onError={(event) => { event.currentTarget.hidden = true; }} />}
                  <span className="sk-home-card-caption"><span className="sk-home-card-title">{drama.title}</span></span>
                </button>
                <small className="sk-home-pick-meta">{[
                  drama.firstAir?.slice(0, 4),
                  drama.score ? `TMDb ${drama.score}/10` : "",
                  providerNames[drama.id]?.[0],
                ].filter(Boolean).join(" · ")}</small>
                {reason && <p className="sk-home-editorial-note">{reason}</p>}
              </li>
            ))}
          </ul>
          {!showAll && picks.length > 1 && <div className="sk-home-pick-dots" role="group" aria-label="Posizione nel carosello">
            {picks.map(({ drama }, index) => <button key={drama.id} type="button" aria-label={`Posizione ${index + 1} di ${picks.length}`}
              aria-pressed={position === index} onClick={() => {
                const list = rail.current;
                if (list) list.scrollLeft = (list.scrollWidth - list.clientWidth) * index / (picks.length - 1);
              }} />)}
          </div>}
          {showAll && <button type="button" className="sk-sec-link" onClick={onCatalog}>Esplora Drama →</button>}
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
