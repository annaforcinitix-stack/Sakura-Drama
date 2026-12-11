import { useRef, useState } from "react";
import type { PointerEvent } from "react";
import { SakuraIcon } from "./SakuraHome";

export type ListStyle = { order?: string[]; covers?: Record<string, string>; seasonReminders?: Record<string, string> };
export const builtInLists = ["Preferiti", "Watchlist", "In visione", "Completati", "Da guardare", "In pausa"] as const;
const coverArt: Record<string, string> = {
  "Preferiti": "blossoms",
  "Watchlist": "cinema",
  "In visione": "lanterns",
  "Completati": "torii",
  "Da guardare": "mountain",
  "In pausa": "petals",
};
const listIcons: Record<string, "heart" | "lists" | "play" | "done" | "drama"> = {
  "Preferiti": "heart", "Watchlist": "drama", "In visione": "play", "Completati": "done",
};
type ListTile = { name: string; count: number; custom: boolean; secret: boolean };
type Props = {
  tiles: ListTile[];
  style: ListStyle;
  onStyle: (update: (previous: ListStyle) => ListStyle) => void;
  onOpen: (name: string, edit?: boolean) => void;
  onRename: (name: string) => void;
  onDelete: (name: string) => void;
  onToggleReminders: (name: string) => void;
  onCreate: (name: string) => boolean;
};

export function orderedLists(names: string[], saved: string[] = []) {
  const valid = new Set(names);
  return [...new Set([...saved.filter((name) => valid.has(name)), ...names])];
}

export function SakuraLists({ tiles, style, onStyle, onOpen, onRename, onDelete, onCreate, onToggleReminders }: Props) {
  const [reordering, setReordering] = useState(false);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [notice, setNotice] = useState("");
  const [menu, setMenu] = useState<string>();
  const [dragging, setDragging] = useState<string>();
  const [over, setOver] = useState<string>();
  const ordered = orderedLists(tiles.map((tile) => tile.name), style.order);
  const drag = useRef<{ from: string; pointer: number; x: number; y: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);

  function move(from: string, to: string) {
    if (from === to) return;
    onStyle((previous) => {
      const next = orderedLists(tiles.map((tile) => tile.name), previous.order);
      const index = next.indexOf(to);
      const fromIndex = next.indexOf(from);
      if (index < 0 || fromIndex < 0) return previous;
      next.splice(fromIndex, 1);
      next.splice(index, 0, from);
      return { ...previous, order: next };
    });
    setNotice(`${from} spostata.`);
  }

  function finishDrag(event: PointerEvent<HTMLButtonElement>, cancelled = false) {
    const current = drag.current;
    if (!current || event.pointerId !== current.pointer) return;
    const target = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-list-tile]")?.dataset.listTile;
    if (current.moved) {
      suppressClick.current = true;
      if (target && !cancelled) move(current.from, target);
      window.setTimeout(() => { suppressClick.current = false; }, 0);
    }
    drag.current = null;
    setDragging(undefined);
    setOver(undefined);
  }

  async function saveCover(file: File, folder: string) {
    try {
      const bitmap = await createImageBitmap(file);
      const canvas = document.createElement("canvas");
      const factor = Math.min(1, 420 / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * factor));
      canvas.height = Math.max(1, Math.round(bitmap.height * factor));
      const context = canvas.getContext("2d");
      if (!context) { bitmap.close(); throw new Error("Immagine non disponibile"); }
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      const cover = canvas.toDataURL("image/webp", 0.75);
      onStyle((previous) => ({ ...previous, covers: { ...previous.covers, [folder]: cover } }));
      setNotice("Copertina salvata.");
      setMenu(undefined);
    } catch {
      setNotice("Impossibile leggere questa immagine.");
    }
  }

  return (
    <section className="sk-list-page" aria-labelledby="sk-list-title">
      <header className="sk-list-header">
        <h1 id="sk-list-title">Le mie liste</h1>
        <button type="button" className="sk-add-pill" aria-expanded={creating} onClick={() => setCreating(!creating)}>
          {creating ? "Chiudi" : "+ Nuova lista"}
        </button>
      </header>
      <p className="sk-list-subtitle">Organizza i tuoi drama, anime e film</p>
      {creating && (
        <form className="sk-list-create" onSubmit={(event) => {
          event.preventDefault();
          if (onCreate(name)) { setName(""); setCreating(false); }
          else setNotice("Inserisci un nome diverso da quelli già in uso.");
        }}>
          <input aria-label="Nome della lista" value={name} onChange={(event) => setName(event.target.value)} />
          <button type="submit" className="sk-add-pill">Crea</button>
        </form>
      )}
      <ul className="sk-list-grid">
        {ordered.map((folder, index) => {
          const tile = tiles.find((item) => item.name === folder)!;
          const cover = style.covers?.[folder] || `/sakura-lists/${coverArt[folder] || "petals"}.webp`;
          return (
            <li className="sk-list-tile" key={folder} data-list-tile={folder} data-dragging={dragging === folder} data-target={over === folder && dragging !== folder}>
              <button type="button" className="sk-list-open" onClick={() => { if (!suppressClick.current) onOpen(folder); }}>
                <img src={cover} alt="" draggable={false} />
                <span className="sk-list-description">
                  <SakuraIcon name={listIcons[folder] || "lists"} />
                  <span>{tile.secret && "🔒 "}{folder}<small>{tile.count} {tile.count === 1 ? "titolo" : "titoli"}</small></span>
                </span>
              </button>
              {reordering && <button type="button" className="sk-list-drag" aria-label={`Riordina ${folder}`}
                onClick={() => { if (!suppressClick.current) setMenu((current) => current === folder ? undefined : folder); }}
                onPointerDown={(event) => {
                  if (event.button !== 0) return;
                  drag.current = { from: folder, pointer: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
                  event.currentTarget.setPointerCapture(event.pointerId);
                }}
                onPointerMove={(event) => {
                  const current = drag.current;
                  if (!current || current.pointer !== event.pointerId) return;
                  if (!current.moved && Math.hypot(event.clientX - current.x, event.clientY - current.y) < 7) return;
                  current.moved = true;
                  setDragging(folder);
                  setMenu(undefined);
                  setOver(document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-list-tile]")?.dataset.listTile);
                }}
                onPointerUp={(event) => finishDrag(event)} onPointerCancel={(event) => finishDrag(event, true)}>⠿</button>}
              <button type="button" className="sk-list-menu-toggle" aria-label={`Opzioni di ${folder}`} aria-expanded={menu === folder}
                onClick={() => setMenu(menu === folder ? undefined : folder)}><SakuraIcon name="more" /></button>
              {menu === folder && (
                <div className="sk-list-menu">
                  <label>Cambia copertina <input type="file" accept="image/*" aria-label={`Cambia copertina di ${folder}`}
                    onChange={(event) => { const file = event.target.files?.[0]; if (file) void saveCover(file, folder); }} /></label>
                  {tile.custom && <>
                    <button type="button" aria-pressed={!!style.seasonReminders?.[folder]} onClick={() => {
                      onToggleReminders(folder);
                      setNotice(style.seasonReminders?.[folder] ? "Promemoria disattivati." : "Promemoria attivati per questa lista.");
                      setMenu(undefined);
                    }}>Avvisami per le nuove stagioni</button>
                    <button type="button" onClick={() => { onOpen(folder, true); setMenu(undefined); }}>Modifica lista</button>
                    <button type="button" onClick={() => { onRename(folder); setMenu(undefined); }}>Rinomina</button>
                    <button type="button" onClick={() => { onDelete(folder); setMenu(undefined); }}>Elimina lista</button>
                  </>}
                  <label>Sposta in posizione
                    <select aria-label={`Posizione di ${folder}`} value={index} onChange={(event) => move(folder, ordered[Number(event.target.value)])}>
                      {ordered.map((item, position) => <option key={item} value={position}>{position + 1}</option>)}
                    </select>
                  </label>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <div className="sk-list-instruction">
        {reordering ? <span>Trascina le liste dal simbolo ⠿ per cambiare l’ordine.</span> : <span>Puoi cambiare l’ordine delle tue liste.</span>}
        <button type="button" className="sk-add-pill" aria-pressed={reordering} onClick={() => setReordering(!reordering)}>
          {reordering ? "Fine" : "Riordina"}
        </button>
      </div>
      {notice && <p role="status" className="sk-muted">{notice}</p>}
    </section>
  );
}
