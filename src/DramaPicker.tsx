import { useEffect, useRef, useState } from "react";
import { isReleasedAsianDrama, localDateString } from "./catalogData";
import type { Drama } from "./App";
import type { ProgressItem } from "./WatchProgress";

export const dramaMoods = [
  { id: "comedy", label: "Voglio ridere", genre: "35", reason: "È una commedia." },
  { id: "romance", label: "Voglio una storia d’amore", genre: "romance", reason: "È un drama romantico." },
  { id: "moving", label: "Voglio commuovermi", genre: "18", reason: "È una serie drammatica." },
  { id: "surprise", label: "Sorprendimi", genre: "", reason: "Una serie asiatica da scoprire." },
] as const;
type Mood = typeof dramaMoods[number];
export type EditorialPick = { drama: Drama; moods: readonly Mood["id"][]; reason: string };

export function DramaPicker({ saved, progress, selection, actorWorks, excludedIds, spotlightId, loadMood, loadProviders, onOpen, onSave }: {
  saved: Drama[];
  progress: ProgressItem[];
  selection: EditorialPick[];
  actorWorks: { drama: Drama; actor: string }[];
  excludedIds: ReadonlySet<number>;
  spotlightId?: number;
  loadMood: (genre: string, signal: AbortSignal) => Promise<Drama[]>;
  loadProviders: (id: number, signal: AbortSignal) => Promise<string[]>;
  onOpen: (drama: Drama) => void;
  onSave: (drama: Drama) => void;
}) {
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDialogElement>(null);
  const [mood, setMood] = useState<Mood>(dramaMoods[0]);
  const [resume, setResume] = useState(false);
  const [chosenId, setChosenId] = useState<number>();
  const [justSaved, setJustSaved] = useState<number>();
  const [dismissed, setDismissed] = useState<number[]>([]);
  const [notice, setNotice] = useState("");
  const [remote, setRemote] = useState<{ genre: string; titles: Drama[]; failed: boolean }>();
  const [provider, setProvider] = useState<{ id: number; names: string[] }>();

  useEffect(() => {
    if (!open || resume) return;
    const controller = new AbortController();
    loadMood(mood.genre, controller.signal).then((titles) => {
      if (!controller.signal.aborted) setRemote({ genre: mood.genre, titles, failed: false });
    }).catch(() => {
      if (!controller.signal.aborted) setRemote({ genre: mood.genre, titles: [], failed: true });
    });
    return () => controller.abort();
  }, [open, resume, mood.genre, loadMood]);

  const today = localDateString(new Date());
  const eligible = (drama: Drama) => isReleasedAsianDrama(drama, today);
  const moodTitles = remote?.genre === mood.genre ? remote.titles.filter(eligible) : [];
  const curated = new Map(selection.filter((item) => mood.id === "surprise" || item.moods.includes(mood.id)).map((item) => [item.drama.id, item]));
  const matches = (drama: Drama) => mood.id === "surprise" || curated.has(drama.id) || moodTitles.some(({ id }) => id === drama.id) ||
    drama.genreIds?.includes(Number(mood.genre));
  const savedIds = new Set(saved.map(({ id }) => id));
  const canSuggest = (id: number) => !excludedIds.has(id) && id !== spotlightId && !dismissed.includes(id) &&
    (!savedIds.has(id) || id === justSaved);
  const eligibleProgress = progress.filter(({ drama }) => eligible(drama));
  const matchingProgress = eligibleProgress.filter(({ drama }) => matches(drama));
  const actors = new Map(actorWorks.filter(({ drama }) => eligible(drama) && matches(drama)).map(({ drama, actor }) => [drama.id, actor]));
  const newTitles = [...new Map([
    ...actorWorks.filter(({ drama }) => actors.has(drama.id)).map(({ drama }) => drama),
    ...[...curated.values()].map(({ drama }) => drama), ...moodTitles,
  ].map((drama) => [drama.id, drama])).values()].filter(({ id }) => canSuggest(id));
  const picks = resume
    ? (matchingProgress.length ? matchingProgress : eligibleProgress).map(({ drama, episode }) =>
      ({ drama, reason: matchingProgress.length ? `Episodio ${episode} da riprendere · ${mood.reason}` : `Hai già iniziato questa serie. Puoi riprendere dall’episodio ${episode}.` }))
    : newTitles.map((drama) => {
      const reason = curated.get(drama.id)?.reason || mood.reason;
      const context = savedIds.has(drama.id) ? "È già in «Da iniziare». "
        : actors.has(drama.id) ? `Nel cast c’è ${actors.get(drama.id)}, che segui. ` : "";
      return { drama, reason: context + reason };
    });
  const current = picks.find(({ drama }) => drama.id === chosenId) ?? picks[0];
  const currentId = current?.drama.id;
  const names = provider?.id === currentId ? provider?.names : undefined;

  useEffect(() => {
    if (!open || !currentId) return;
    const controller = new AbortController();
    loadProviders(currentId, controller.signal).then((names) => {
      if (!controller.signal.aborted) setProvider({ id: currentId, names });
    }).catch(() => {});
    return () => controller.abort();
  }, [open, currentId, loadProviders]);

  return <section className="sk-home-shelf sk-home-personal sk-drama-picker" data-open={open} aria-labelledby="sk-picker-title">
    <header className="sk-home-shelf-head">
      <h2 id="sk-picker-title">Scegli per me</h2>
      <button type="button" aria-haspopup="dialog" aria-expanded={open} aria-controls="sk-picker-panel" onClick={() => {
        panel.current?.showModal();
        setOpen(true);
        setChosenId(currentId);
      }}>Trova un drama →</button>
    </header>
    <dialog ref={panel} className="sk-picker-panel" id="sk-picker-panel" aria-labelledby="sk-picker-dialog-title"
      onClose={() => { setOpen(false); setJustSaved(undefined); }} onClick={(event) => {
        if (event.target === event.currentTarget) panel.current?.close();
      }}>
      <div className="sk-picker-body">
      <header className="sk-picker-heading">
        <h2 id="sk-picker-dialog-title">Scegli per me</h2>
        <button type="button" className="sk-add-pill" autoFocus onClick={() => panel.current?.close()}>Chiudi</button>
      </header>
      <div role="group" aria-label="Tipo di visione" className="sk-picker-controls">
        <button type="button" className="sk-add-pill" aria-pressed={!resume} onClick={() => { setResume(false); setChosenId(undefined); }}>Inizia un drama</button>
        <button type="button" className="sk-add-pill" aria-pressed={resume} onClick={() => { setResume(true); setChosenId(undefined); }}>Continua una serie</button>
      </div>
      <div role="group" aria-label="Come ti senti?" className="sk-picker-controls">
        {dramaMoods.map((item) => <button key={item.id} type="button" className="sk-add-pill" aria-pressed={mood.id === item.id}
          onClick={() => {
            setMood(item);
            const options = resume ? eligibleProgress.map(({ drama }) => drama) : newTitles;
            setChosenId(item.id === "surprise" ? options[Math.floor(Math.random() * options.length)]?.id : undefined);
          }}>{item.label}</button>)}
      </div>
      {notice && <p role="status">{notice} <button type="button" className="sk-sec-link" onClick={() => {
        setDismissed((previous) => previous.slice(0, -1));
        setNotice("");
      }}>Annulla</button></p>}
      {current ? <>
        <div className="sk-picker-result" aria-live="polite">
          {current.drama.image && <img src={current.drama.image} alt="" loading="lazy" />}
          <div><h3>{current.drama.title}</h3>
            {(current.drama.firstAir || current.drama.score) && <small>{[
              current.drama.firstAir?.slice(0, 4), current.drama.score ? `TMDb ${current.drama.score}/10` : "",
            ].filter(Boolean).join(" · ")}</small>}
            <p>{current.reason}</p>
            {!!names?.length && <small>Disponibile in Italia su {names.join(", ")}</small>}
          </div>
        </div>
        <div className="sk-picker-controls">
          <button type="button" className="sk-add-pill" onClick={() => { panel.current?.close(); onOpen(current.drama); }}>Apri scheda</button>
          {!resume && <button type="button" className="sk-add-pill" disabled={saved.some(({ id }) => id === currentId)}
            onClick={() => { setChosenId(currentId); setJustSaved(currentId); onSave(current.drama); }}>{saved.some(({ id }) => id === currentId) ? "Salvato" : "Salva per dopo"}</button>}
          {!resume && <button type="button" className="sk-sec-link" onClick={() => {
            setDismissed((previous) => [...previous, current.drama.id]);
            setNotice(`${current.drama.title} escluso dai suggerimenti della Home.`);
          }}>Non mi interessa</button>}
          {picks.length > 1 && <button type="button" className="sk-add-pill" onClick={() => setChosenId(picks[(picks.indexOf(current) + 1) % picks.length].drama.id)}>Proponimene un altro</button>}
        </div>
      </> : <p role="status">{resume ? "Nessun drama in corso idoneo al suggerimento." :
        remote?.genre !== mood.genre ? "Cerco nel catalogo…" :
        remote.failed ? "Il catalogo al momento non risponde." : "Nessun titolo trovato per questo umore."}</p>}
      </div>
    </dialog>
  </section>;
}
