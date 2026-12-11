import { useEffect, useRef, useState } from "react";
import { localDateString } from "./catalogData";
import { SakuraIcon } from "./SakuraHome";

export type Season = { season_number: number; air_date: string | null };
type Subscription = { id: number; title: string; since: string };
type Entry = { checked: number; seasons: Season[] };
type Cache = { titles: Record<number, Entry>; read: string[] };
type Notice = { key: string; id: number; title: string; season: number; date: string; released: boolean };

const refreshAfter = 6 * 60 * 60 * 1000;
const emptyCache: Cache = { titles: {}, read: [] };

function readCache(key: string): Cache {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || "null");
    if (saved?.titles && Array.isArray(saved.read)) return saved;
  } catch {
    // The inbox can be rebuilt from the tracked titles.
  }
  return emptyCache;
}

export function useSeasonReminders(
  uid: string,
  subscriptions: Subscription[],
  fetchSeasons: (id: number, signal: AbortSignal) => Promise<Season[]>,
) {
  const key = `sakura_season_inbox_${uid}`;
  const [stored, setStored] = useState(() => ({ key, cache: uid ? readCache(key) : emptyCache }));
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [today, setToday] = useState(() => localDateString(new Date()));
  const pending = useRef<AbortController | null>(null);
  const cache = stored.key === key ? stored.cache : emptyCache;
  const current = useRef(cache);
  const ids = subscriptions.map(({ id }) => id).join(",");

  useEffect(() => {
    current.current = uid ? readCache(key) : emptyCache;
    setStored({ key, cache: current.current });
  }, [key, uid]);

  function save(next: Cache) {
    current.current = next;
    setStored({ key, cache: next });
    try { localStorage.setItem(key, JSON.stringify(next)); } catch {}
  }

  async function check(force = false) {
    setToday(localDateString(new Date()));
    if (!uid || pending.current || document.visibilityState === "hidden") return;
    const queued = ids ? ids.split(",").map(Number).filter((id) =>
      force || Date.now() - (current.current.titles[id]?.checked || 0) >= refreshAfter
    ) : [];
    if (!queued.length) return;

    const controller = new AbortController();
    pending.current = controller;
    setLoading(true);
    setFailed(false);
    try {
      for (let offset = 0; offset < queued.length; offset += 4) {
        const batch = await Promise.allSettled(queued.slice(offset, offset + 4).map(async (id) => ({
          id, seasons: await fetchSeasons(id, controller.signal),
        })));
        if (controller.signal.aborted) return;
        const titles = { ...current.current.titles };
        for (const result of batch) {
          if (result.status === "rejected") setFailed(true);
          else titles[result.value.id] = { seasons: result.value.seasons, checked: Date.now() };
        }
        save({ ...current.current, titles });
      }
    } finally {
      if (pending.current === controller) {
        pending.current = null;
        setLoading(false);
      }
    }
  }

  useEffect(() => {
    setLoading(false);
    setFailed(false);
    const refresh = () => { void check(); };
    refresh();
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    const timer = window.setInterval(refresh, 60_000);
    return () => {
      pending.current?.abort();
      pending.current = null;
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
      window.clearInterval(timer);
    };
  }, [key, ids, fetchSeasons]);

  const notices = subscriptions.flatMap(({ id, title, since }) =>
    (cache.titles[id]?.seasons || []).flatMap(({ season_number: season, air_date: date }): Notice[] => {
      if (season < 2 || !date || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date < since) return [];
      const released = date <= today;
      return [{ key: `${id}:${season}:${released ? "released" : date}`, id, title, season, date, released }];
    })
  ).sort((a, b) => Number(b.released) - Number(a.released) ||
    (a.released ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)));

  const unread = notices.filter((item) => !cache.read.includes(item.key)).length;
  return {
    notices, unread, loading, failed, today,
    refresh: () => void check(true),
    markRead: () => {
      if (unread) save({ ...current.current, read: [...new Set([...current.current.read, ...notices.map((item) => item.key)])] });
    },
  };
}

export function SeasonReminders({ inbox, tracking, onCalendar, onOpenTitle }: {
  inbox: ReturnType<typeof useSeasonReminders>;
  tracking: boolean;
  onCalendar: () => void;
  onOpenTitle: (id: number) => void;
}) {
  const formatDate = new Intl.DateTimeFormat("it-IT", { dateStyle: "long", timeZone: "UTC" });
  return (
    <section className="sk-catalog" aria-labelledby="sk-reminders-title">
      <header className="sk-catalog-heading">
        <SakuraIcon name="bell" />
        <div><h1 id="sk-reminders-title">Promemoria</h1><p>Nuove stagioni dei drama che segui</p></div>
      </header>
      <div className="sk-secondary-actions">
        <button type="button" className="sk-add-pill" onClick={onCalendar}>Calendario On Air</button>
        {tracking && <button type="button" className="sk-add-pill" disabled={inbox.loading} onClick={inbox.refresh}>Controlla adesso</button>}
      </div>
      {inbox.loading && <p className="sk-catalog-muted" role="status">Controllo delle stagioni…</p>}
      {inbox.failed && <p className="sk-catalog-muted" role="alert">Alcuni titoli non sono stati aggiornati. Puoi riprovare.</p>}
      {!inbox.notices.length && !inbox.loading && !inbox.failed && (
        <p className="sk-catalog-muted">{tracking ? "Nessuna nuova stagione con una data disponibile." : "Attiva i promemoria dal menu di una lista nel Profilo."}</p>
      )}
      <ul className="sk-news-list sk-reminder-list">
        {inbox.notices.map((item) => (
          <li key={item.key}>
            <button type="button" className="sk-news-card" onClick={() => onOpenTitle(item.id)}>
              <span className="sk-news-copy">
                <small>{item.released ? (item.date === inbox.today ? "In uscita oggi" : "Uscita") : "Data prevista"}</small>
                <strong>{item.title} · Stagione {item.season}</strong>
                <span>{formatDate.format(new Date(item.date))}</span>
              </span>
              <span aria-hidden="true">›</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
