import type { Drama } from "./appTypes";
import { SakuraIcon } from "./SakuraHome";
import { WatchProgress } from "./WatchProgress";

type WatchPanelProps = {
  continueWatching: { drama: Drama; episode: number; date?: string }[];
  toStart: Drama[];
  openDrama: (drama: Drama) => Promise<void>;
  updateEpisode: (drama: Drama, episode: number, markOnly?: boolean) => void;
  navigate: (page: any) => void;
};

export function WatchPanel({ continueWatching, toStart, openDrama, updateEpisode, navigate }: WatchPanelProps) {
  return (
    <>
          <header className="sk-catalog-heading sk-secondary-heading">
            <SakuraIcon name="play" /><h1>Da vedere</h1>
            <button className="sk-add-pill" onClick={() => navigate("Discover")}>+ Esplora</button>
          </header>

          <section aria-labelledby="sk-watch-continue">
            <h2 id="sk-watch-continue">Continua a guardare</h2>
            <WatchProgress items={continueWatching} onOpen={openDrama}
              onMark={(drama, episode) => updateEpisode(drama, episode, true)} />
            {!continueWatching.length && <p className="sk-muted">Nessun drama in corso.</p>}
          </section>
          <section className="sk-personal-panel" aria-labelledby="sk-watch-start">
            <h2 id="sk-watch-start">Da iniziare</h2>
            <WatchProgress items={toStart.map((drama) => ({ drama, episode: 1 }))} onOpen={openDrama}
              onMark={(drama, episode) => updateEpisode(drama, episode, true)} />
            {!toStart.length && <p className="sk-muted">Salva un drama in «Da iniziare» per ritrovarlo qui.</p>}
          </section>
    </>
  );
}
