import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import type { createCatalogApi } from "./catalogData";
import { localDateString } from "./catalogData";

type Api = ReturnType<typeof createCatalogApi>;
type Seasons = Awaited<ReturnType<Api["loadSeasons"]>>;
type Episodes = Awaited<ReturnType<Api["loadSeasonEpisodes"]>>;

export function SeasonEpisodes({ id, fallback, watched, watchedSpecials, loadSeasons, loadEpisodes, onToggle, onToggleSpecial, onDiscuss }: {
  id: number;
  fallback: ReactNode;
  watched: number[];
  watchedSpecials: number[];
  loadSeasons: Api["loadSeasons"];
  loadEpisodes: Api["loadSeasonEpisodes"];
  onToggle: (episode: number) => void;
  onToggleSpecial: (episode: number) => void;
  onDiscuss: (episode: number) => void;
}) {
  const [seasons, setSeasons] = useState<Seasons>();
  const [season, setSeason] = useState<number>();
  const [selectedEpisode, setSelectedEpisode] = useState<number>();
  const [result, setResult] = useState<{ season: number; episodes: Episodes; error?: boolean }>();
  const [last, setLast] = useState<{ index: number; special: boolean; seen: boolean }>();
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    loadSeasons(id, controller.signal).then((data) => {
      if (controller.signal.aborted) return;
      const ordered = data.filter((item) => Number.isSafeInteger(item.season_number))
        .sort((a, b) => a.season_number - b.season_number);
      setSeasons(ordered);
      setSeason(ordered.find((item) => item.season_number > 0)?.season_number ?? ordered[0]?.season_number);
    }).catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [id, loadSeasons]);

  useEffect(() => {
    if (season === undefined) return;
    const controller = new AbortController();
    loadEpisodes(id, season, controller.signal).then((episodes) => {
      if (!controller.signal.aborted) setResult({ season, episodes });
    }).catch(() => {
      if (!controller.signal.aborted) setResult({ season, episodes: [], error: true });
    });
    return () => controller.abort();
  }, [id, season, retry, loadEpisodes]);

  if (error || seasons?.length === 0) return <><p className="sk-muted">Dettaglio delle stagioni non disponibile.</p>{fallback}</>;
  if (season === undefined) return <p className="sk-muted" role="status">Caricamento delle stagioni…</p>;

  const earlier = seasons?.filter(({ season_number }) => season_number > 0 && season_number < season) || [];
  const canMap = season > 0 && earlier.every(({ episode_count }) => Number.isSafeInteger(episode_count) && Number(episode_count) >= 0);
  const special = season === 0;
  const offset = earlier.reduce((count, item) => count + (item.episode_count || 0), 0);
  const active = result?.season === season ? result : undefined;
  const today = localDateString(new Date());
  const isSeen = (number: number) => special ? watchedSpecials.includes(number) : canMap && watched.includes(offset + number);
  const isFuture = (episode: Episodes[number]) => Boolean(episode.air_date && episode.air_date > today);
  const next = active?.episodes.find((episode) => !isSeen(episode.episode_number));
  const detail = active?.episodes.find((episode) => episode.episode_number === selectedEpisode) || next || active?.episodes[0];

  return <section className="sk-season-episodes" aria-label="Dettaglio per stagione">
    <label>Stagione
      <select value={season} onChange={(event) => { setSeason(Number(event.target.value)); setSelectedEpisode(undefined); }}>
        {seasons?.map((item) => <option key={item.season_number} value={item.season_number}>
          {item.season_number === 0 ? "Speciali" : `Stagione ${item.season_number}`}
        </option>)}
      </select>
    </label>
    {special && <p className="sk-muted">Gli speciali visti sono salvati separatamente dal progresso della serie.</p>}
    {!special && !canMap && <p className="sk-muted">Manca il numero di episodi di una stagione precedente. Puoi consultare questa stagione.</p>}
    {last && (last.special ? watchedSpecials : watched).includes(last.index) === last.seen &&
      <button type="button" className="sk-add-pill" onClick={() => {
        (last.special ? onToggleSpecial : onToggle)(last.index);
        setLast(undefined);
      }}>Annulla ultimo segno</button>}
    {!active ? <p role="status">Caricamento degli episodi…</p> : active.error ? <p role="alert">
      Impossibile caricare gli episodi. <button type="button" className="sk-sec-link" onClick={() => { setResult(undefined); setRetry((current) => current + 1); }}>Riprova</button>
    </p> : active.episodes.length === 0 ? <p className="sk-muted">Nessun episodio pubblicato per questa stagione.</p> :
      <>
        {next && <p className="sk-muted">Prossimo episodio · {next.episode_number}{isFuture(next) ? " · In arrivo" : ""}</p>}
        <ol className="sk-season-grid" aria-label="Seleziona episodio">
          {active.episodes.map((episode) => {
            const number = episode.episode_number;
            const seen = isSeen(number);
            return <li key={number}><button type="button" className="sk-pill"
              aria-label={`Episodio ${number}${seen ? ", visto" : ""}`}
              aria-pressed={detail?.episode_number === number}
              data-seen={seen} data-next={next?.episode_number === number}
              disabled={isFuture(episode) && !seen} onClick={() => setSelectedEpisode(number)}>
              {seen ? "✓ " : ""}{number}
            </button></li>;
          })}
        </ol>
        {detail && <div className="sk-card sk-season-detail">
          <h4>{detail.episode_number}. {detail.name || "Episodio"}</h4>
          <p className="sk-muted">{[detail.air_date?.split("-").reverse().join("/"),
            detail.runtime ? `${detail.runtime} min` : ""].filter(Boolean).join(" · ") || "Data e durata non disponibili"}</p>
          {(canMap || special) && <div className="sk-season-actions">
            <button type="button" className="sk-add-pill" aria-pressed={isSeen(detail.episode_number)}
              disabled={isFuture(detail) && !isSeen(detail.episode_number)} onClick={() => {
                const index = special ? detail.episode_number : offset + detail.episode_number;
                setSelectedEpisode(detail.episode_number);
                (special ? onToggleSpecial : onToggle)(index);
                setLast({ index, special, seen: !isSeen(detail.episode_number) });
              }}>{isSeen(detail.episode_number) ? "Segna come non visto" : isFuture(detail) ? "In arrivo" : "Segna visto"}</button>
            {canMap && <button type="button" className="sk-sec-link" onClick={() => onDiscuss(offset + detail.episode_number)}>Commenti</button>}
          </div>}
        </div>}
      </>}
  </section>;
}
