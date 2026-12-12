import { useEffect, useState } from "react";

type History = {
  id: number;
  completed: boolean;
  hasSavedGenres: boolean;
  episodes: number[];
};

type Metadata = {
  format: "drama" | "miniseries" | "other" | "unknown";
  hasGenres: boolean;
  minutes: Record<number, number>;
};

type LoadMetadata = (id: number, throughEpisode: number, signal: AbortSignal) => Promise<Metadata>;

export function ProfileStatistics({ history, folders, filmCount, loadMetadata }: {
  history: History[];
  folders: number;
  filmCount: number;
  loadMetadata: LoadMetadata;
}) {
  const requestKey = JSON.stringify(history.map(({ id, episodes }) => [id, Math.max(0, ...episodes)]));
  const [results, setResults] = useState<{ key: string; titles: Record<number, Metadata> }>();
  useEffect(() => {
    const controller = new AbortController();
    const queue = JSON.parse(requestKey) as [number, number][];
    const titles: Record<number, Metadata> = {};
    async function worker() {
      while (queue.length && !controller.signal.aborted) {
        const [id, throughEpisode] = queue.shift()!;
        try {
          titles[id] = await loadMetadata(id, throughEpisode, controller.signal);
        } catch {
          // A title with unavailable metadata still counts towards the saved totals.
        }
      }
    }
    void Promise.all(Array.from({ length: 3 }, worker)).then(() => {
      if (!controller.signal.aborted) setResults({ key: requestKey, titles });
    });
    return () => controller.abort();
  }, [requestKey, loadMetadata]);

  const metadata = results?.key === requestKey ? results.titles : {};
  const loading = history.length > 0 && results?.key !== requestKey;
  const completed = history.filter((entry) => entry.completed);
  const completedIn = (format: Metadata["format"]) => completed.filter(({ id }) => metadata[id]?.format === format).length;
  const unknownFormat = completed.filter(({ id }) => !metadata[id] || metadata[id].format === "unknown").length;
  const unknownGenre = completed.filter(({ id, hasSavedGenres }) => !metadata[id]?.hasGenres && !hasSavedGenres).length;
  const watched = history.reduce((total, entry) => total + entry.episodes.length, 0);
  let minutes = 0;
  let covered = 0;
  for (const { id, episodes } of history) {
    for (const episode of episodes) {
      const runtime = metadata[id]?.minutes[episode];
      if (runtime > 0) {
        minutes += runtime;
        covered++;
      }
    }
  }

  return (
    <section className="sk-profile-statistics" aria-labelledby="sk-profile-statistics" aria-busy={loading}>
      <h2 id="sk-profile-statistics">Statistiche</h2>
      <dl className="sk-profile-stats">
        <div><dt>Drama visti</dt><dd>{loading ? "…" : completedIn("drama")}</dd></div>
        <div><dt>Film visti</dt><dd>{filmCount}</dd></div>
        <div><dt>Miniserie viste</dt><dd>{loading ? "…" : completedIn("miniseries")}</dd></div>
        <div><dt>Titoli completati</dt><dd>{completed.length + filmCount}</dd></div>
        <div><dt>Episodi completati</dt><dd>{watched}</dd></div>
        <div><dt>Liste personali</dt><dd>{folders}</dd></div>
      </dl>
      {loading ? <p className="sk-muted" role="status">Recupero tipo, generi e durate da TMDb…</p> : (
        <>
          {covered > 0 && <p className="sk-muted">Tempo di visione registrato · {Math.floor(minutes / 60)} h {minutes % 60} min</p>}
          {watched > 0 && <p className="sk-muted">Durata disponibile per {covered} di {watched} episodi visti.</p>}
          {unknownFormat > 0 && <p className="sk-muted">Titoli completati con tipo non disponibile · {unknownFormat}</p>}
          {unknownGenre > 0 && <p className="sk-muted">Titoli completati senza genere registrato · {unknownGenre}</p>}
        </>
      )}
    </section>
  );
}
