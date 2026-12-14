import { useEffect, useState } from "react";
import { SakuraIcon } from "./SakuraHome";
import "./SakuraOst.css";

type Track = {
  id: string;
  drama: string;
  title: string;
  artist: string;
  art: string;
  dramaId: number;
  release: string;
  videoId?: string;
};

const tracks: Track[] = [
  { id: "sudden-shower", drama: "Lovely Runner", title: "Sudden Shower", artist: "ECLIPSE", art: "track-1", dramaId: 230923, release: "2024-04-08" },
  { id: "stay-with-me", drama: "Goblin", title: "Stay With Me", artist: "CHANYEOL & Punch", art: "track-2", dramaId: 67915, release: "2016-12-03", videoId: "pcKR0LPwoYs" },
  { id: "love-you-with-all-my-heart", drama: "Queen of Tears", title: "Love You With All My Heart", artist: "Crush", art: "track-3", dramaId: 197067, release: "2024-03-24" },
  { id: "here-i-am-again", drama: "Crash Landing on You", title: "Here I Am Again", artist: "Baek Yerin", art: "track-4", dramaId: 94796, release: "2020-01-12" },
  { id: "always", drama: "Descendants of the Sun", title: "Always", artist: "Yoon Mirae", art: "track-5", dramaId: 65143, release: "2016-02-18" },
  { id: "starlight", drama: "True Beauty", title: "Starlight", artist: "Chani (SF9)", art: "track-6", dramaId: 112888, release: "2021-01-14" },
];

const themedPlaylists = [
  { name: "Melodie romantiche", art: "track-3", trackIds: ["sudden-shower", "love-you-with-all-my-heart", "always"] },
  { name: "Drama sotto le stelle", art: "track-2", trackIds: ["stay-with-me", "here-i-am-again", "starlight"] },
] as const;

type Playlist = { id: string; name: string; trackIds: string[] };
type Library = { favorites: string[]; playlists: Playlist[] };
const emptyLibrary: Library = { favorites: [], playlists: [] };
const tabs = ["In evidenza", "Nuove", "Preferiti", "Playlist"] as const;

function readLibrary(key: string): Library {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || "null") as Library | null;
    if (Array.isArray(saved?.favorites) && Array.isArray(saved?.playlists)) return saved;
  } catch {
    // A blocked or invalid local store should not prevent listening.
  }
  return emptyLibrary;
}

function TrackArt({ track, poster }: { track: Track; poster?: string }) {
  const fallback = `/sakura-ost/${track.art}.webp`;
  return <img src={poster || fallback} alt="" loading="lazy" decoding="async"
    onError={(event) => {
      if (poster && event.currentTarget.getAttribute("src") === poster) event.currentTarget.src = fallback;
    }} />;
}

export function SakuraOst({ userId, loadPoster }: {
  userId: string;
  loadPoster: (id: number, signal: AbortSignal) => Promise<string>;
}) {
  const storageKey = `sakura:ost:${userId}`;
  const [library, setLibrary] = useState(() => readLibrary(storageKey));
  const [storageError, setStorageError] = useState(false);
  const [tab, setTab] = useState<typeof tabs[number]>("In evidenza");
  const [themePlaylist, setThemePlaylist] = useState<(typeof themedPlaylists)[number]>();
  const [selectedId, setSelectedId] = useState("stay-with-me");
  const [queue, setQueue] = useState<string[]>(() => {
    try {
      const entries: unknown = JSON.parse(localStorage.getItem(`${storageKey}:queue`) || "[]");
      return Array.isArray(entries) ? [...new Set(entries.filter((id) => tracks.some((track) => track.id === id)))] : [];
    } catch { return []; }
  });
  const [shareStatus, setShareStatus] = useState("");
  const [playing, setPlaying] = useState(false);
  const [playlistId, setPlaylistId] = useState("");
  const [editingPlaylist, setEditingPlaylist] = useState(false);
  const [trackQuery, setTrackQuery] = useState("");
  const [name, setName] = useState("");
  const selected = tracks.find(({ id }) => id === selectedId) ?? tracks[0];
  const [posters, setPosters] = useState<Record<number, string>>({});
  const dramaId = selected.dramaId;
  const poster = posters[dramaId];
  useEffect(() => {
    if (poster !== undefined) return;
    const controller = new AbortController();
    loadPoster(dramaId, controller.signal).then((image) => {
      if (!controller.signal.aborted) setPosters((current) => ({ ...current, [dramaId]: image }));
    }).catch(() => {});
    return () => controller.abort();
  }, [dramaId, poster, loadPoster]);
  const playlist = library.playlists.find(({ id }) => id === playlistId) ?? library.playlists[0];
  const cutoff = Date.now() - 90 * 86400000;
  const tabTracks = tab === "Nuove" ? tracks.filter(({ release }) => Date.parse(release) >= cutoff && Date.parse(release) <= Date.now())
    .sort((a, b) => b.release.localeCompare(a.release))
    : tab === "Preferiti" ? tracks.filter(({ id }) => library.favorites.includes(id))
    : tab === "Playlist" && !editingPlaylist ? tracks.filter(({ id }) => playlist?.trackIds.includes(id))
    : tab === "In evidenza" && themePlaylist ? tracks.filter(({ id }) => themePlaylist.trackIds.some((trackId) => trackId === id)) : tracks;
  const term = trackQuery.trim().toLocaleLowerCase("it");
  const visibleTracks = tabTracks.filter((track) => `${track.title} ${track.artist} ${track.drama}`.toLocaleLowerCase("it").includes(term));
  const search = `${selected.title} ${selected.artist} ${selected.drama} OST`;

  function updateQueue(next: string[]) {
    setQueue(next);
    try { localStorage.setItem(`${storageKey}:queue`, JSON.stringify(next)); } catch {}
  }

  function selectQueueTrack(id: string) {
    setPlaying(false);
    setSelectedId(id);
    setShareStatus("");
  }

  async function shareTrack() {
    const url = selected.videoId ? `https://www.youtube.com/watch?v=${selected.videoId}` :
      `https://www.youtube.com/results?search_query=${encodeURIComponent(search)}`;
    try {
      if (navigator.share) await navigator.share({ title: selected.title, url });
      else {
        await navigator.clipboard.writeText(url);
        setShareStatus("Link copiato.");
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) setShareStatus("Impossibile condividere il brano.");
    }
  }

  function save(next: Library) {
    setLibrary(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }

  function toggleFavorite(id: string) {
    save({ ...library, favorites: library.favorites.includes(id)
      ? library.favorites.filter((item) => item !== id) : [...library.favorites, id] });
  }

  function togglePlaylistTrack(id: string) {
    if (!playlist) return;
    save({ ...library, playlists: library.playlists.map((item) => item.id === playlist.id ? {
      ...item, trackIds: item.trackIds.includes(id) ? item.trackIds.filter((trackId) => trackId !== id) : [...item.trackIds, id],
    } : item) });
  }

  return (
    <section className="sk-ost-page" aria-labelledby="sk-ost-title">
      <div aria-hidden="true" style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none" }}>
        {["♪","♫","♩","♪","♬","♫","♪","♩"].map((note, i) => (
          <span key={i} className="sk-ost-note" style={{ left: `${4 + i * 13}%`, animationDelay: `${i * 1.3}s`, fontSize: `${18 + (i % 3) * 8}px` }}>{note}</span>
        ))}
      </div>
      <header className="sk-catalog-heading">
        <SakuraIcon name="ost" />
        <div><h1 id="sk-ost-title">Colonne sonore</h1><p>OST di Sakura Universe</p></div>
      </header>
      <div className="sk-news-tabs" role="group" aria-label="Sezioni OST">
        {tabs.map((item) => <button type="button" key={item} aria-pressed={tab === item} onClick={() => { setTab(item); setThemePlaylist(undefined); }}>{item}</button>)}
      </div>
      <article className="sk-ost-player" aria-label="Brano selezionato">
        {playing && selected.videoId ? (
          <iframe title={`Player YouTube di ${selected.title}`}
            src={`https://www.youtube-nocookie.com/embed/${selected.videoId}?autoplay=1`}
            allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
        ) : <TrackArt key={selected.id} track={selected} poster={poster} />}
        <div className="sk-ost-player-copy">
          <small>{selected.drama}</small>
          <h2>{selected.title}</h2>
          <p>{selected.artist}</p>
          <a className="sk-ost-title-link" href={`https://www.themoviedb.org/tv/${selected.dramaId}`} target="_blank" rel="noreferrer">Scheda del drama su TMDb</a>
          <div className="sk-ost-player-links">
            {selected.videoId && <button className="sk-catalog-button" type="button" onClick={() => setPlaying(!playing)}>
              {playing ? "Chiudi player" : "Riproduci da YouTube"}
            </button>}
            <a href={selected.videoId ? `https://www.youtube.com/watch?v=${selected.videoId}`
              : `https://www.youtube.com/results?search_query=${encodeURIComponent(search)}`} target="_blank" rel="noreferrer">YouTube</a>
            <a href={`https://open.spotify.com/search/${encodeURIComponent(search)}`} target="_blank" rel="noreferrer">Spotify</a>
            <a href={`https://music.apple.com/it/search?term=${encodeURIComponent(search)}`} target="_blank" rel="noreferrer">Apple Music</a>
            <button type="button" className="sk-add-pill" aria-pressed={queue.includes(selected.id)}
              onClick={() => updateQueue(queue.includes(selected.id) ? queue.filter((id) => id !== selected.id) : [...queue, selected.id])}>
              {queue.includes(selected.id) ? "Rimuovi dalla coda" : "Aggiungi alla coda"}
            </button>
            <button type="button" className="sk-add-pill" onClick={() => void shareTrack()}>Condividi brano</button>
          </div>
        </div>
      </article>
      {shareStatus && <p role="status">{shareStatus}</p>}
      {queue.length > 0 && <details className="sk-ost-themed">
        <summary>Coda d’ascolto ({queue.length})</summary>
        <p className="sk-muted">Seleziona un brano, poi scegli il servizio da cui ascoltarlo.</p>
        <ol className="sk-personal-events">
          {queue.map((id) => {
            const track = tracks.find((item) => item.id === id);
            return track && <li key={id}><button type="button" className="sk-sec-link"
              aria-pressed={selected.id === id} onClick={() => selectQueueTrack(id)}>{track.title}</button></li>;
          })}
        </ol>
        {queue.indexOf(selected.id) < queue.length - 1 && <button type="button" className="sk-add-pill"
          onClick={() => selectQueueTrack(queue[queue.indexOf(selected.id) + 1])}>Prossimo nella coda</button>}
      </details>}
      {tab === "Playlist" && (
        <div className="sk-ost-playlists">
          <form onSubmit={(event) => {
            event.preventDefault();
            const trimmed = name.trim();
            if (!trimmed) return;
            const id = crypto.randomUUID();
            save({ ...library, playlists: [...library.playlists, { id, name: trimmed, trackIds: [] }] });
            setPlaylistId(id);
            setEditingPlaylist(true);
            setName("");
          }}>
            <input aria-label="Nome playlist" placeholder="Nome playlist" maxLength={60}
              value={name} onChange={(event) => setName(event.target.value)} />
            <button type="submit" className="sk-catalog-button" disabled={!name.trim()}>Crea playlist</button>
          </form>
          {playlist && <label>Playlist <select value={playlist.id} onChange={(event) => { setPlaylistId(event.target.value); setEditingPlaylist(false); }}>
            {library.playlists.map((item) => <option value={item.id} key={item.id}>{item.name} · {item.trackIds.length}</option>)}
          </select></label>}
          {playlist && <button type="button" className="sk-catalog-link" onClick={() => setEditingPlaylist(!editingPlaylist)}>
            {editingPlaylist ? "Mostra la playlist" : "Modifica brani"}
          </button>}
          <p>Playlist e preferiti sono salvati su questo dispositivo.</p>
        </div>
      )}
      {storageError && <p role="alert">Il browser non ha salvato le modifiche sul dispositivo.</p>}
      <input className="sk-ost-search sk-area" type="search" aria-label="Cerca brani, artisti o drama"
        placeholder="Cerca brani, artisti o drama…" value={trackQuery} onChange={(event) => setTrackQuery(event.target.value)} />
      {themePlaylist && <h2 className="sk-ost-list-heading">{themePlaylist.name}</h2>}
      {visibleTracks.length ? <ul className="sk-ost-tracks">
        {visibleTracks.map((track) => (
          <li key={track.id}>
            <button type="button" className="sk-ost-track" aria-pressed={selected.id === track.id}
              onClick={() => { if (selected.id !== track.id) setPlaying(false); setSelectedId(track.id); }}>
              <TrackArt track={track} poster={posters[track.dramaId]} />
              <span><strong>{track.title}</strong><small>{track.artist} · {track.drama}</small></span>
            </button>
            {tab === "Playlist" && playlist && editingPlaylist ? (
              <button type="button" className="sk-ost-action" aria-label={`Includi ${track.title} nella playlist`}
                aria-pressed={playlist.trackIds.includes(track.id)} onClick={() => togglePlaylistTrack(track.id)}>
                <SakuraIcon name={playlist.trackIds.includes(track.id) ? "done" : "lists"} />
              </button>
            ) : <button type="button" className="sk-ost-action" aria-label={`Preferiti · ${track.title}`}
              aria-pressed={library.favorites.includes(track.id)} onClick={() => toggleFavorite(track.id)}>
              <SakuraIcon name="heart" />
            </button>}
          </li>
        ))}
      </ul> : <p className="sk-catalog-muted">{term ? "Nessun brano corrispondente." : tab === "Nuove" ? "Nessuna uscita negli ultimi 90 giorni nel catalogo OST." : tab === "Playlist" ? "Nessun brano in questa playlist." : "Nessun brano tra i preferiti."}</p>}
      {tab === "In evidenza" && <section className="sk-ost-themed" aria-labelledby="sk-ost-themed-title">
        <h2 id="sk-ost-themed-title">Playlist Sakura</h2>
        <div>
          {themedPlaylists.map((item) => <button key={item.name} type="button" className="sk-add-pill"
            aria-pressed={themePlaylist?.name === item.name} onClick={() => {
              if (themePlaylist?.name === item.name) setThemePlaylist(undefined);
              else {
                setThemePlaylist(item);
                setPlaying(false);
                setSelectedId(item.trackIds[0]);
              }
            }}>
            <img src={`/sakura-ost/${item.art}.webp`} alt="" loading="lazy" />
            {item.name}
          </button>)}
        </div>
      </section>}
    </section>
  );
}
