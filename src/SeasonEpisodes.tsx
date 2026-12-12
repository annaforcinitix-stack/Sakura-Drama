import { useEffect, useState } from "react";
import type { createCatalogApi } from "./catalogData";
import { localDateString } from "./catalogData";

type Api = ReturnType<typeof createCatalogApi>;
type Seasons = Awaited<ReturnType<Api["loadSeasons"]>>;
type Episodes = Awaited<ReturnType<Api["loadSeasonEpisodes"]>>;

export function SeasonEpisodes({ id, watched, watchedSpecials, loadSeasons, loadEpisodes, onToggle, onToggleSpecial, onDiscuss }: {
  id: number;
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

  if (error || seasons?.length === 0) return <p className="sk-muted">Dettaglio delle stagioni non disponibile. Puoi usare il riepilogo episodi.</p>;
  if (season === undefined) return <p className="sk-muted" role="status">Caricamento delle stagioni…</p>;

  const earlier = seasons?.filter(({ season_number }) => season_number > 0 && season_number < season) || [];
  const canMap = season > 0 && earlier.every(({ episode_count }) => Number.isSafeInteger(episode_count) && Number(episode_count) >= 0);
  const special = season === 0;
  const offset = earlier.reduce((count, item) => count + (item.episode_count || 0), 0);
  const active = result?.season === season ? result : undefined;
  const today = localDateString(new Date());

  return <section className="sk-season-episodes" aria-label="Dettaglio per stagione">
    <label>Stagione
      <select value={season} onChange={(event) => setSeason(Number(event.target.value))}>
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
      <ol>{active.episodes.map((episode) => {
        const index = offset + episode.episode_number;
        const seen = special ? watchedSpecials.includes(episode.episode_number) : canMap && watched.includes(index);
        const future = !!episode.air_date && episode.air_date > today;
        return <li key={episode.episode_number}>
          <div>
            <strong>{episode.episode_number}. {episode.name || "Episodio"}</strong>
            <small>{[episode.air_date?.split("-").reverse().join("/"), episode.runtime ? `${episode.runtime} min` : ""].filter(Boolean).join(" · ")}</small>
          </div>
          {(canMap || special) && <div className="sk-season-actions">
            <button type="button" className="sk-add-pill" aria-pressed={seen} disabled={future} aria-label={`Visto: episodio ${episode.episode_number}`}
              onClick={() => {
                const episodeIndex = special ? episode.episode_number : index;
                (special ? onToggleSpecial : onToggle)(episodeIndex);
                setLast({ index: episodeIndex, special, seen: !seen });
              }}>{future ? "In arrivo" : seen ? "Visto" : "Segna visto"}</button>
            {canMap && <button type="button" className="sk-sec-link" onClick={() => onDiscuss(index)}>Commenti</button>}
          </div>}
        </li>;
      })}</ol>}
  </section>;
}
