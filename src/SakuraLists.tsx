import { Fragment, useRef, useState } from "react";
import type { PointerEvent } from "react";
import { SakuraIcon } from "./SakuraHome";

export type ListStyle = { order?: string[]; pinned?: string[]; covers?: Record<string, string>; seasonReminders?: Record<string, string> };
export const builtInLists = ["Preferiti", "Watchlist", "In visione", "Completati", "Da guardare", "In pausa", "Abbandonati"] as const;
const listDisplayNames: Record<string, string> = { "Watchlist": "Tutti i titoli", "Da guardare": "Da iniziare" };
export const listDisplayName = (name: string) => listDisplayNames[name] || name;
const coverArt: Record<string, string> = {
  "Preferiti": "blossoms",
  "Watchlist": "cinema",
  "In visione": "lanterns",
  "Completati": "torii",
  "Da guardare": "mountain",
  "In pausa": "petals",
};
const coverGallery = [
  ["blossoms", "Viale di ciliegi"],
  ["cinema", "Cinema"],
  ["lanterns", "Lanterne al tramonto"],
  ["torii", "Torii"],
  ["mountain", "Monte Fuji"],
  ["petals", "Petali di ciliegio"],
] as const;

const coverPath = (art: string) => `/sakura-lists/${art}.webp`;

function defaultCovers(tiles: ListTile[]) {
  const covers = new Map<string, string>();
  const custom = tiles.filter(({ name }) => !Object.hasOwn(coverArt, name));
  custom.forEach(({ name }, index) => {
    covers.set(name, coverPath(coverGallery[index % coverGallery.length][0]));
  });
  for (const [name, art] of Object.entries(coverArt)) covers.set(name, coverPath(art));
  return covers;
}

const listIcons: Record<string, "heart" | "lists" | "play" | "done" | "drama"> = {
  "Preferiti": "heart", "Watchlist": "drama", "In visione": "play", "Completati": "done",
};
type ListTile = { name: string; count: number; custom: boolean; secret: boolean; posters?: string[] };
type Props = {
  tiles: ListTile[];
  style: ListStyle;
  onStyle: (update: (previous: ListStyle) => ListStyle) => void;
  onOpen: (name: string, edit?: boolean) => void;
  onRename: (name: string) => void;
  onDelete: (name: string) => void;
  onMerge: (source: string, target: string) => void;
  onEmpty: (name?: string) => void;
  onToggleReminders: (name: string) => void;
  onCreate: (name: string) => boolean;
};

export function orderedLists(names: string[], saved: string[] = []) {
  const valid = new Set(names);
  return [...new Set([...saved.filter((name) => valid.has(name)), ...names])];
}

export function SakuraLists({ tiles, style, onStyle, onOpen, onRename, onDelete, onMerge, onEmpty, onCreate, onToggleReminders }: Props) {
  const [reordering, setReordering] = useState(false);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [notice, setNotice] = useState("");
  const [mergeSource, setMergeSource] = useState("");
  const [mergeTarget, setMergeTarget] = useState("");
  const [showEmpty, setShowEmpty] = useState(false);
  const [coverFolder, setCoverFolder] = useState("");
  const coverDialog = useRef<HTMLDialogElement>(null);
  const [menu, setMenu] = useState<string>();
  const [dragging, setDragging] = useState<string>();
  const [over, setOver] = useState<string>();
  const fallbacks = defaultCovers(tiles);
  const personal = tiles.filter(({ custom }) => custom);
  const ordered = orderedLists(personal.map(({ name }) => name), style.order);
  const pinned = new Set(style.pinned || []);
  const similarKey = (name: string) => name.toLocaleLowerCase("it").replace(/^top\s+/, "").trim();
  const candidates = personal.filter(({ name }) => name !== mergeSource);
  const emptyCount = personal.filter(({ name, count }) => count === 0 && !pinned.has(name)).length;
  const similarPairs = personal.flatMap(({ name }) => personal
    .filter((other) => other.name > name && similarKey(other.name) === similarKey(name))
    .map((other) => [name, other.name] as const));
  const emptyPersonal = new Set(personal.filter(({ name, count }) => count === 0 && !pinned.has(name)).map(({ name }) => name));
  const displayed = reordering ? ordered : [
    "Da guardare", "Completati",
    ...ordered.filter((folder) => pinned.has(folder)),
    ...ordered.filter((folder) => !pinned.has(folder) && !emptyPersonal.has(folder)),
    ...(showEmpty ? ordered.filter((folder) => emptyPersonal.has(folder)) : []),
  ];
  const drag = useRef<{ from: string; pointer: number; x: number; y: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);

  function move(from: string, to: string) {
    if (from === to) return;
    onStyle((previous) => {
      const next = orderedLists(ordered, previous.order);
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

  function chooseCover(folder: string, cover?: string) {
    onStyle((previous) => {
      const covers = { ...previous.covers };
      if (cover) covers[folder] = cover;
      else delete covers[folder];
      return { ...previous, covers };
    });
    setNotice(cover ? "Copertina aggiornata." : "Copertina predefinita ripristinata.");
    coverDialog.current?.close();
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

  const collectionHeading = (
    <li className="sk-list-collection-heading">
      <h2>Collezioni personali</h2>
      {emptyCount > 0 && <button type="button" className="sk-sec-link" aria-expanded={showEmpty}
        onClick={() => setShowEmpty(!showEmpty)}>
        {showEmpty ? "Nascondi liste vuote" : `Liste vuote · ${emptyCount}`}
      </button>}
    </li>
  );

  return (
    <section className="sk-list-page" aria-labelledby="sk-list-title">
      <header className="sk-list-header">
        <h1 id="sk-list-title">Le mie liste</h1>
        <button type="button" className="sk-add-pill" aria-pressed={reordering} disabled={personal.length < 2 && !reordering} onClick={() => setReordering(!reordering)}>
          {reordering ? "Fine" : "⠿ Riordina"}
        </button>
      </header>
      {reordering && <p className="sk-list-subtitle" role="status">Trascina le collezioni dal simbolo ⠿ per cambiare l’ordine.</p>}
      {!reordering && <>
        <section className="sk-list-status" aria-labelledby="sk-list-status-title">
          <h2 id="sk-list-status-title">Stati di visione</h2>
          <div className="sk-status-chips">
            {["In visione", "In pausa", "Abbandonati"].map((name) => (
              <button type="button" key={name} onClick={() => onOpen(name)}>
                {listDisplayName(name)} <strong>{tiles.find((tile) => tile.name === name)?.count || 0}</strong>
              </button>
            ))}
          </div>
        </section>
        <div className="sk-list-shortcuts" role="group" aria-label="Raccolta e preferiti">
          {["Watchlist", "Preferiti"].map((name) => (
            <button type="button" key={name} className="sk-sec-link" onClick={() => onOpen(name)}>
              {listDisplayName(name)} · {tiles.find((tile) => tile.name === name)?.count || 0}
            </button>
          ))}
        </div>
      </>}
      {mergeSource && <form className="sk-list-create sk-list-merge" onSubmit={(event) => {
        event.preventDefault();
        if (!mergeTarget) return;
        onMerge(mergeSource, mergeTarget);
        setMergeSource("");
        setMergeTarget("");
      }}>
        <label>Unisci «{mergeSource}» in
          <select id="sk-list-merge-target" value={mergeTarget} onChange={(event) => setMergeTarget(event.target.value)} required>
            <option value="">Scegli una lista</option>
            {candidates.map(({ name }) => <option key={name}>{name}</option>)}
          </select>
        </label>
        <button type="submit" className="sk-add-pill" disabled={!mergeTarget}>Continua</button>
        <button type="button" className="sk-sec-link" onClick={() => setMergeSource("")}>Annulla</button>
      </form>}
      <ul className="sk-list-grid">
        {displayed.map((folder, position) => {
          const index = ordered.indexOf(folder);
          const tile = tiles.find((item) => item.name === folder)!;
          const fallback = fallbacks.get(folder) ?? coverPath("petals");
          const customCover = style.covers?.[folder];
          const posters = customCover ? [customCover] : tile.posters?.slice(0, 3) || [];
          const covers = posters.length ? posters : [fallback];
          return (
            <Fragment key={folder}>
              {!reordering && position === 2 && collectionHeading}
            <li className="sk-list-tile" data-list-tile={folder} data-dragging={dragging === folder} data-target={over === folder && dragging !== folder}>
              <button type="button" className="sk-list-open" onClick={() => { if (!suppressClick.current) onOpen(folder); }}>
                <span className="sk-list-posters" data-count={covers.length}>
                  {covers.map((poster, posterIndex) => (
                    <img key={`${poster}-${posterIndex}`} src={poster} alt="" draggable={false} loading="lazy" decoding="async" onError={(event) => {
                      if (event.currentTarget.getAttribute("src") !== fallback) event.currentTarget.src = fallback;
                    }} />
                  ))}
                </span>
                <span className="sk-list-description">
                  <SakuraIcon name={listIcons[folder] || "lists"} />
                  <span>{tile.secret && "🔒 "}{listDisplayName(folder)}{pinned.has(folder) && <small>Fissata</small>}<small>{tile.count} {tile.count === 1 ? "titolo" : "titoli"}</small></span>
                </span>
              </button>
              {reordering && <button type="button" className="sk-list-drag" aria-label={`Riordina ${listDisplayName(folder)}`}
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
              <button type="button" className="sk-list-menu-toggle" aria-label={`Opzioni di ${listDisplayName(folder)}`} aria-expanded={menu === folder}
                onClick={() => setMenu(menu === folder ? undefined : folder)}><SakuraIcon name="more" /></button>
              {menu === folder && (
                <div className="sk-list-menu">
                  <button type="button" onClick={() => {
                    setCoverFolder(folder);
                    coverDialog.current?.showModal();
                    setMenu(undefined);
                  }}>Scegli dalla raccolta</button>
                  <label>Carica una copertina <input type="file" accept="image/*" aria-label={`Cambia copertina di ${listDisplayName(folder)}`}
                    onChange={(event) => { const file = event.target.files?.[0]; if (file) void saveCover(file, folder); }} /></label>
                  {tile.custom && <>
                    <button type="button" onClick={() => {
                      onStyle((previous) => ({
                        ...previous, pinned: pinned.has(folder)
                          ? (previous.pinned || []).filter((name) => name !== folder)
                          : [...(previous.pinned || []), folder],
                      }));
                      setMenu(undefined);
                    }}>{pinned.has(folder) ? "Rimuovi dai fissati" : "Fissa in alto"}</button>
                    {personal.length > 1 && <button type="button" onClick={() => {
                      setMergeSource(folder);
                      setMergeTarget(personal.find(({ name }) => name !== folder &&
                        similarKey(name) === similarKey(folder))?.name || "");
                      setMenu(undefined);
                    }}>Unisci con un’altra lista</button>}

                    <button type="button" aria-pressed={!!style.seasonReminders?.[folder]} onClick={() => {
                      onToggleReminders(folder);
                      setNotice(style.seasonReminders?.[folder] ? "Promemoria disattivati." : "Promemoria attivati per questa lista.");
                      setMenu(undefined);
                    }}>Avvisami per le nuove stagioni</button>
                    <button type="button" onClick={() => { onOpen(folder, true); setMenu(undefined); }}>Modifica lista</button>
                    <button type="button" onClick={() => { onRename(folder); setMenu(undefined); }}>Rinomina</button>
                    <button type="button" disabled={!tile.count} onClick={() => { onEmpty(folder); setMenu(undefined); }}>Svuota questa lista</button>
                    <button type="button" onClick={() => { onDelete(folder); setMenu(undefined); }}>Elimina lista</button>
                  </>}
                  <div className="sk-list-move" role="group" aria-label={`Sposta ${listDisplayName(folder)}`}>
                    <button type="button" disabled={index <= 0}
                      onClick={() => move(folder, ordered[index - 1])}>↑ Sposta su</button>
                    <button type="button" disabled={index >= ordered.length - 1}
                      onClick={() => move(folder, ordered[index + 1])}>↓ Sposta giù</button>
                  </div>
                </div>
              )}
            </li>
            </Fragment>
          );
        })}
        {!reordering && <>
          {displayed.length === 2 && collectionHeading}
          <li className="sk-list-tile sk-list-new">
            {creating ? <form className="sk-list-create" onSubmit={(event) => {
              event.preventDefault();
              if (onCreate(name)) { setName(""); setCreating(false); }
              else setNotice("Inserisci un nome diverso da quelli già in uso.");
            }}>
              <label>Nome della collezione
                <input autoFocus value={name} onChange={(event) => setName(event.target.value)} />
              </label>
              <button type="submit" className="sk-add-pill">Crea</button>
              <button type="button" className="sk-sec-link" onClick={() => setCreating(false)}>Annulla</button>
            </form> : <button type="button" className="sk-list-open" onClick={() => setCreating(true)}>
              <span aria-hidden="true">+</span>
              <strong>Nuova collezione</strong>
            </button>}
          </li>
        </>}
      </ul>
      <dialog ref={coverDialog} className="sk-list-cover-dialog" aria-labelledby="sk-list-cover-title"
        onClose={() => {
          document.querySelectorAll<HTMLButtonElement>(".sk-list-menu-toggle").forEach((button) => {
            if (button.closest<HTMLElement>("[data-list-tile]")?.dataset.listTile === coverFolder) button.focus();
          });
          setCoverFolder("");
        }}>
        <header>
          <h2 id="sk-list-cover-title">Copertina di {listDisplayName(coverFolder)}</h2>
          <button type="button" className="sk-add-pill" aria-label="Chiudi raccolta copertine" onClick={() => coverDialog.current?.close()}>×</button>
        </header>
        <div className="sk-list-cover-gallery">
          {coverGallery.map(([art, label]) => {
            const cover = coverPath(art);
            return <button type="button" key={art} aria-pressed={(style.covers?.[coverFolder] || fallbacks.get(coverFolder)) === cover}
              onClick={() => chooseCover(coverFolder, cover)}>
              <img src={cover} alt="" loading="lazy" decoding="async" />{label}
            </button>;
          })}
        </div>
        {style.covers && Object.hasOwn(style.covers, coverFolder) &&
          <button type="button" className="sk-sec-link" onClick={() => chooseCover(coverFolder)}>Ripristina copertina predefinita</button>}
      </dialog>
      {!reordering && personal.length > 0 && <details className="sk-list-management">
        <summary>Gestisci liste</summary>
        <button type="button" className="sk-sec-link" disabled={!personal.some(({ count }) => count > 0)}
          onClick={() => onEmpty()}>Svuota tutte le liste personali</button>
        {similarPairs.map(([first, second]) => (
          <p className="sk-muted" key={`${first}:${second}`}>
            Liste simili: «{first}» e «{second}».{" "}
            <button type="button" className="sk-sec-link" onClick={() => {
              setMergeSource(first);
              setMergeTarget(second);
              requestAnimationFrame(() => document.getElementById("sk-list-merge-target")?.focus());
            }}>Uniscile</button>
          </p>
        ))}
      </details>}
      {notice && <p role="status" className="sk-muted">{notice}</p>}
    </section>
  );
}
