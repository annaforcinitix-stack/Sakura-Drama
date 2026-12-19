import type { Drama } from "./appTypes";
import { localDateString } from "./catalogData";

export type ProgressItem = { drama: Drama; episode: number; date?: string };

export function WatchProgress({ items, onOpen, onMark }: {
  items: ProgressItem[];
  onOpen: (drama: Drama) => void;
  onMark: (drama: Drama, episode: number) => void;
}) {
  if (!items.length) return null;
  const today = localDateString(new Date());
  return <ul className="sk-progress-list">
    {items.map(({ drama, episode, date }) => (
      <li key={drama.id} className="sk-progress-card">
        <button type="button" className="sk-progress-open" onClick={() => onOpen(drama)}>
          {drama.image && <img src={drama.image} alt="" loading="lazy" />}
          <span><strong>{drama.title}</strong><small>{drama.movie ? "Film da vedere" : `Episodio ${episode}${drama.episodes ? ` di ${drama.episodes}` : ""}`}
            {date && <> · <time dateTime={date}>{date.split("-").reverse().join("/")}</time></>}
          </small>{!drama.movie && drama.episodes ? <span className="sk-progress-bar"><span style={{ width: `${Math.min(100, Math.round(((episode-1)/drama.episodes)*100))}%` }} /></span> : null}<small>{!drama.movie && drama.episodes ? `${Math.min(100, Math.round(((episode-1)/drama.episodes)*100))}% completato` : ""}</small></span>
        </button>
        <button type="button" className="sk-add-pill" aria-label={`Segna visto: ${drama.title}, episodio ${episode}`}
          disabled={!!date && date > today} onClick={() => onMark(drama, episode)}>Segna visto</button>
      </li>
    ))}
  </ul>;
}
