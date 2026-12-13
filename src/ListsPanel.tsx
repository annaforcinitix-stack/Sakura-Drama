import type { Dispatch, SetStateAction } from "react";
import type { Drama, Prog } from "./appTypes";
import { SakuraLists, builtInLists, listDisplayName } from "./SakuraLists";
import type { ListStyle } from "./SakuraLists";

type ListsPanelProps = {
  listRemoval: { uid?: string; label: string } | undefined;
  userUid: string;
  undoListRemoval: () => void;
  activeFolder: string;
  folders: string[];
  myDramas: Drama[];
  inFolder: (drama: Drama, name: string) => boolean | undefined;
  secretFolders: string[];
  listStyle: ListStyle;
  setListStyle: Dispatch<SetStateAction<ListStyle>>;
  setActiveFolder: Dispatch<SetStateAction<string>>;
  setListSearch: Dispatch<SetStateAction<string>>;
  setEditLists: Dispatch<SetStateAction<boolean>>;
  navigate: (page: any) => void;
  addFolder: (name: string) => boolean;
  renameFolder: (name: string) => void;
  deleteFolder: (name: string) => void;
  mergeFolders: (source: string, target: string) => Promise<void>;
  emptyPersonalLists: (name?: string, ids?: number[]) => Promise<void>;
  toggleSeasonReminders: (name: string) => void;
  folderDramas: Drama[];
  pickRandomDrama: () => void;
  shareFolderList: (folderName: string, list: Drama[]) => void;
  editLists: boolean;
  listSearch: string;
  newFolder: string;
  setNewFolder: Dispatch<SetStateAction<string>>;
  createFolder: () => void;
  toggleSecretFolder: (name: string) => void;
  getP: (id: number) => Prog;
  toggleFolder: (id: number, name: string) => void;
  selectedListTitles: number[];
  setSelectedListTitles: Dispatch<SetStateAction<number[]>>;
  openDrama: (drama: Drama) => Promise<void>;
};

export function ListsPanel({
  listRemoval, userUid, undoListRemoval, activeFolder, folders, myDramas,
  inFolder, secretFolders, listStyle, setListStyle, setActiveFolder,
  setListSearch, setEditLists, navigate, addFolder, renameFolder, deleteFolder,
  mergeFolders, emptyPersonalLists, toggleSeasonReminders, folderDramas,
  pickRandomDrama, shareFolderList, editLists, listSearch, newFolder,
  setNewFolder, createFolder, toggleSecretFolder, getP, toggleFolder,
  selectedListTitles, setSelectedListTitles, openDrama,
}: ListsPanelProps) {
  return (
    <>
      {listRemoval && listRemoval.uid === userUid && (
        <div className="sk-card" role="status">{listRemoval.label} <button type="button" className="sk-sec-link" onClick={undoListRemoval}>Annulla</button></div>
      )}
      {!activeFolder && (
            <SakuraLists tiles={[...new Set([...builtInLists.filter((name) => name !== "In pausa"), ...folders, "In pausa"])].map((name) => ({
              name, count: myDramas.filter((drama) => inFolder(drama, name)).length,
              custom: folders.includes(name), secret: secretFolders.includes(name), posters: myDramas.filter((drama) => inFolder(drama, name)).map((drama) => drama.image).filter(Boolean).slice(0, 4),
            }))} style={listStyle} onStyle={setListStyle}
              onOpen={(name, edit = false) => { setActiveFolder(name); setListSearch(""); setEditLists(edit); navigate("Lists"); }}
              onCreate={addFolder} onRename={renameFolder} onDelete={deleteFolder} onMerge={(source, target) => void mergeFolders(source, target)} onEmpty={(name) => void emptyPersonalLists(name)} onToggleReminders={toggleSeasonReminders} />
      )}
      {activeFolder && (
                <>
                  <header className="sk-catalog-heading sk-list-detail-heading">
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <button className="sk-icon-btn" onClick={() => { setActiveFolder(""); navigate("Lists"); }} title="Tutte le liste">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
                      </button>
                      <h1>{listDisplayName(activeFolder)}{secretFolders.includes(activeFolder) ? " 🔒" : ""}</h1>
                    </div>
                                        <div style={{ display: "flex", gap: "8px" }}>
                      {folderDramas.length > 1 && (
                        <button className="sk-icon-btn" onClick={pickRandomDrama} title="Pesca un titolo a caso">
                          🎲
                        </button>
                      )}
                      {folderDramas.length > 0 && !secretFolders.includes(activeFolder) && (
                        <button className="sk-icon-btn" onClick={() => shareFolderList(activeFolder, folderDramas)} title="Condividi lista">
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
                        </button>
                      )}
                      <button className="sk-icon-btn" onClick={() => setEditLists(!editLists)} title="Gestisci liste">
                        {editLists ? (
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                        ) : (
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                        )}
                      </button>
                    </div>
                    
                  </header>
                  

          <div className="sk-search-bar" style={{ marginBottom: "14px" }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9e7b89" strokeWidth="2.3"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input placeholder={`Cerca in ${listDisplayName(activeFolder)}...`} value={listSearch} onChange={(e) => setListSearch(e.target.value)} />
            {listSearch && (
              <button onClick={() => setListSearch("")} style={{ background: "none", border: "none", color: "#e63973", fontWeight: 800, cursor: "pointer", padding: "0 6px" }}>✕</button>
            )}
          </div>

          {editLists && (
            <div className="sk-card">
              <div style={{ display: "flex", gap: "8px", marginBottom: folders.includes(activeFolder) ? "12px" : "0" }}>
                <input style={{ flex: 1, background: "#fdf6f8", color: "#1f171b", border: "1px solid #efd0dc", borderRadius: "99px", padding: "8px 14px", fontSize: "0.84rem", outline: "none" }} placeholder="Nuova lista personale..." value={newFolder} onChange={(e) => setNewFolder(e.target.value)} />
                <button className="sk-add-pill" onClick={createFolder}>+ Crea</button>
              </div>
              {folders.includes(activeFolder) && (
                <>
                  <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
                    <button onClick={() => toggleSecretFolder(activeFolder)} className={`sk-pill ${secretFolders.includes(activeFolder) ? "active" : ""}`} style={{ padding: "5px 12px", fontSize: "0.74rem" }}>
                      {secretFolders.includes(activeFolder) ? "🔒 Lista segreta (attiva)" : "🔓 Lista pubblica"}
                    </button>
                    <div style={{ display: "flex", gap: "10px" }}>
                      <button onClick={() => renameFolder(activeFolder)} style={{ background: "none", border: "none", color: "#e63973", fontSize: "0.75rem", fontWeight: 700, cursor: "pointer" }}>Rinomina</button>
                      <button onClick={() => deleteFolder(activeFolder)} style={{ background: "none", border: "none", color: "#dc2626", fontSize: "0.75rem", fontWeight: 700, cursor: "pointer" }}>Elimina</button>
                    </div>
                  </div>
                  {myDramas.length > 0 && (
                    <div style={{ display: "flex", gap: "6px", overflowX: "auto", paddingBottom: "4px" }}>
                      {myDramas.map((d) => {
                        const inF = (getP(d.id).folders || []).includes(activeFolder);
                        return (
                          <button key={d.id} onClick={() => toggleFolder(d.id, activeFolder)} className={`sk-pill ${inF ? "active" : ""}`} style={{ padding: "5px 12px", fontSize: "0.74rem" }}>
                            {inF ? `✓ ${d.title}` : `+ ${d.title}`}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {editLists && folders.includes(activeFolder) && folderDramas.length > 0 && (
            <section className="sk-card sk-list-bulk" aria-label="Rimozione multipla">
              <button type="button" className="sk-sec-link" disabled={!selectedListTitles.length}
                onClick={() => void emptyPersonalLists(activeFolder, selectedListTitles)}>
                Rimuovi selezionati ({selectedListTitles.length})
              </button>
              {folderDramas.map((drama) => <label key={drama.id}>
                <input type="checkbox" checked={selectedListTitles.includes(drama.id)} onChange={(event) => {
                  const { checked } = event.target;
                  setSelectedListTitles((current) => checked ? [...current, drama.id] : current.filter((id) => id !== drama.id));
                }} /> {drama.title}
              </label>)}
            </section>
          )}
          {folderDramas.length === 0 ? (
            <div className="sk-card" style={{ textAlign: "center", padding: "28px 16px" }}>
              <p className="sk-muted">Nessun titolo trovato in questa raccolta.</p>
            </div>
          ) : (
            <div className="sk-grid3">
              {folderDramas.map((d) => {
                const p = getP(d.id);
                const badge = p.watched === d.episodes ? "Finale" : p.watched > 0 ? `Ep. ${p.watched}` : "Nuovo";
                return (
                  <div key={d.id} onClick={() => openDrama(d)}>
                    <div className="sk-grid-item">
                      {d.image ? <img src={d.image} alt={d.title} /> : <div style={{ aspectRatio: "2/3", background: "#fce8ef", borderRadius: "12px", display: "flex", alignItems: "center", justifyContent: "center", padding: "8px", textAlign: "center", fontSize: "0.75rem" }}>{d.title}</div>}
                      <span className="sk-grid-badge">{badge}</span>
                    </div>
                    <div className="sk-grid-title">{d.title}</div>
                  </div>
                );
              })}
            </div>
          )}
                                  </>
      )}
    </>
  );
}
