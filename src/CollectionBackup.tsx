import { useState } from "react";
import type { Drama, Prog } from "./appTypes";
import type { ListStyle } from "./SakuraLists";

export type CollectionData = {
  myDramas: Drama[];
  tracker: Record<number, Prog>;
  folders: string[];
  secretFolders: string[];
  listStyle: ListStyle;
  watchedFilms: Record<number, string>;
};

type Backup = Partial<CollectionData> & { exportedAt?: string };
const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);
const strings = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === "string");
const idMap = (value: unknown, validate: (item: unknown) => boolean) =>
  isRecord(value) && Object.entries(value).every(([id, item]) => /^[1-9]\d*$/.test(id) && validate(item));

function readBackup(text: string): Backup {
  const data: unknown = JSON.parse(text);
  if (!isRecord(data) || (data.version !== undefined && data.version !== 1)) throw new Error();
  const valid = {
    myDramas: Array.isArray(data.myDramas) && data.myDramas.every((d: unknown) =>
      isRecord(d) && Number.isSafeInteger(d.id) && Number(d.id) > 0 && typeof d.title === "string" &&
      typeof d.country === "string" && Number.isSafeInteger(d.episodes) && Number(d.episodes) >= 0 &&
      typeof d.image === "string" && typeof d.description === "string"),
    tracker: idMap(data.tracker, (item) => isRecord(item) && Number.isSafeInteger(item.watched) &&
      Number(item.watched) >= 0 && (item.abandoned === undefined || typeof item.abandoned === "boolean") &&
      (item.rewatches === undefined || (Number.isSafeInteger(item.rewatches) && Number(item.rewatches) >= 0)) &&
      (item.rewatch === undefined || (isRecord(item.rewatch) && Number.isSafeInteger(item.rewatch.episodeCount) &&
        Number(item.rewatch.episodeCount) > 0 && Number.isSafeInteger(item.rewatch.watched) &&
        Number(item.rewatch.watched) >= 0 && Number(item.rewatch.watched) <= Number(item.rewatch.episodeCount))) &&
      (item.privateReview === undefined || (typeof item.privateReview === "string" && item.privateReview.length <= 600)) && (item.folders === undefined || strings(item.folders)) &&
      [item.watchedList, item.watchedSpecials].every((episodes) => episodes === undefined || (Array.isArray(episodes) &&
        episodes.every((episode) => Number.isSafeInteger(episode) && episode > 0)))),
    folders: strings(data.folders),
    secretFolders: strings(data.secretFolders),
    listStyle: isRecord(data.listStyle) &&
      (data.listStyle.order === undefined || strings(data.listStyle.order)) &&
      (data.listStyle.pinned === undefined || strings(data.listStyle.pinned)) &&
      [data.listStyle.covers, data.listStyle.seasonReminders].every((field) =>
        field === undefined || (isRecord(field) && Object.values(field).every((item) => typeof item === "string"))),
    watchedFilms: idMap(data.watchedFilms, (item) => typeof item === "string"),
  };
  const fields = Object.keys(valid) as (keyof CollectionData)[];
  const present = fields.filter((field) => Object.hasOwn(data, field));
  if (!present.length || present.some((field) => !valid[field])) throw new Error();
  return {
    ...Object.fromEntries(present.map((field) => [field, data[field]])),
    exportedAt: typeof data.exportedAt === "string" && Number.isFinite(Date.parse(data.exportedAt)) ? data.exportedAt : undefined,
  };
}

export function CollectionBackup({ current, onRestore, confirm }: {
  current: CollectionData;
  onRestore: (data: Backup, replace: boolean) => void;
  confirm: (message: string) => Promise<boolean>;
}) {
  const [text, setText] = useState("");
  const [preview, setPreview] = useState<Backup>();
  const [status, setStatus] = useState("");
  const [lastExport, setLastExport] = useState(() => localStorage.getItem("sakura_last_collection_backup") || "");
  function prepare(value: string) {
    setText(value);
    setPreview(undefined);
    try {
      setPreview(readBackup(value));
      setStatus("");
    } catch { setStatus("Backup non valido. Controlla che il file contenga un backup JSON di Sakura."); }
  }
  async function exportData(copy: boolean) {
    const exportedAt = new Date().toISOString();
    const payload = JSON.stringify({ version: 1, exportedAt, ...current }, null, 2);
    try {
      if (copy) await navigator.clipboard.writeText(payload);
      else {
        const url = URL.createObjectURL(new Blob([payload], { type: "application/json" }));
        const link = document.createElement("a");
        link.href = url;
        link.download = `sakura-backup-${exportedAt.slice(0, 10)}.json`;
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
      setLastExport(exportedAt);
      localStorage.setItem("sakura_last_collection_backup", exportedAt);
      setStatus(copy ? "Backup copiato negli appunti." : "Download del backup avviato.");
    } catch { setStatus("Impossibile esportare il backup."); }
  }
  async function restore(replace: boolean) {
    if (!preview) return;
    if (replace && !await confirm("Sostituire i dati delle sezioni presenti nel backup? Puoi annullare e scegliere Unisci.")) return;
    onRestore(preview, replace);
    setText("");
    setPreview(undefined);
    setStatus(replace ? "Backup ripristinato." : "Backup unito alla raccolta.");
  }

  return <section className="sk-collection-backup" aria-label="Backup della raccolta">
    <div className="sk-backup-actions">
      <button type="button" className="sk-add-pill" onClick={() => void exportData(false)}>Scarica backup JSON</button>
      <button type="button" className="sk-add-pill" onClick={() => void exportData(true)}>Copia backup</button>
    </div>
    {lastExport && <p className="sk-muted">Ultimo backup su questo dispositivo · {new Date(lastExport).toLocaleString("it-IT")}</p>}
    <label>Carica un backup Sakura
      <input type="file" accept=".json,application/json" onChange={async (event) => {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = "";
        if (!file) return;
        try { prepare(await file.text()); } catch { setStatus("Impossibile leggere il file."); }
      }} />
    </label>
    <textarea className="sk-area" aria-label="Codice backup" placeholder="Oppure incolla il codice backup"
      value={text} onChange={(event) => { setText(event.target.value); setPreview(undefined); setStatus(""); }} />
    {text && !preview && <button type="button" className="sk-add-pill" onClick={() => prepare(text)}>Controlla backup</button>}
    {preview && <div className="sk-backup-preview">
      <h3>Anteprima del ripristino</h3>
      <ul>
        {preview.exportedAt && <li>Data del backup · {new Date(preview.exportedAt).toLocaleString("it-IT")}</li>}
        {preview.myDramas && <li>Serie · {preview.myDramas.length}</li>}
        {preview.watchedFilms && <li>Film visti · {Object.keys(preview.watchedFilms).length}</li>}
        {preview.folders && <li>Liste personali · {preview.folders.length}</li>}
        {preview.tracker && <li>Titoli con dati di visione · {Object.keys(preview.tracker).length}</li>}
      </ul>
      <p className="sk-muted">Unisci aggiunge le voci mancanti e conserva i dati già presenti quando un titolo compare in entrambe le raccolte.</p>
      <div className="sk-backup-actions">
        <button type="button" className="sk-catalog-button" onClick={() => void restore(false)}>Unisci</button>
        <button type="button" className="sk-add-pill" onClick={() => void restore(true)}>Sostituisci</button>
        <button type="button" className="sk-add-pill" onClick={() => { setPreview(undefined); setText(""); }}>Annulla</button>
      </div>
    </div>}
    {status && <p role="status">{status}</p>}
  </section>;
}
