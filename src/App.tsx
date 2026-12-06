import { useState, useEffect } from "react";
import "./App.css";

type Drama = { id: number; title: string; country: string; episodes: number; image: string; description: string; isIt?: boolean; };
type Prog = { watched: number; watchedList?: number[]; rating: number; note: string; favorite: boolean; watchlist: boolean; paused?: boolean; platform?: string; folders?: string[]; };

const emptyP: Prog = { watched: 0, watchedList: [], rating: 0, note: "", favorite: false, watchlist: false, paused: false, platform: "", folders: [] };
const getApi = () => "https://" + ["api", "tvmaze", "com"].join(".");
const getTransApi = () => "https://" + ["api", "mymemory", "translated", "net"].join(".");

const formatCountry = (c: string) => {
  if (c.includes("Korea")) return "Corea del Sud";
  if (c === "China") return "Cina";
  if (c === "Japan") return "Giappone";
  if (c === "Thailand") return "Thailandia";
  return c;
};
function App() {
  const [nav, setNav] = useState("Watch");
  const [query, setQuery] = useState("");
  const [webResults, setWebResults] = useState<Drama[]>([]);
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<Drama | null>(null);
  const [showImport, setShowImport] = useState(false);
  const [bulkText, setBulkText] = useState("");
  const [backupText, setBackupText] = useState("");

  const [folders, setFolders] = useState<string[]>(() => JSON.parse(localStorage.getItem("sakura_v3_folders") || '["Top Drama","BL"]'));
  const [activeFolder, setActiveFolder] = useState("Preferiti");
  const [newFolder, setNewFolder] = useState("");

  const [myDramas, setMyDramas] = useState<Drama[]>(() => JSON.parse(localStorage.getItem("sakura_v3_dramas") || "[]"));
  const [tracker, setTracker] = useState<Record<number, Prog>>(() => JSON.parse(localStorage.getItem("sakura_v3_prog") || "{}"));

  useEffect(() => { localStorage.setItem("sakura_v3_folders", JSON.stringify(folders)); }, [folders]);
  useEffect(() => { localStorage.setItem("sakura_v3_dramas", JSON.stringify(myDramas)); }, [myDramas]);
  useEffect(() => { localStorage.setItem("sakura_v3_prog", JSON.stringify(tracker)); }, [tracker]);

  const getP = (id: number) => tracker[id] || emptyP;
  const setP = (id: number, ch: Partial<Prog>) => setTracker((prev) => ({ ...prev, [id]: { ...getP(id), ...ch } }));

  const toggleEpisode = (d: Drama, epNum: number) => {
    const p = getP(d.id);
    const list = p.watchedList && p.watchedList.length > 0 ? [...p.watchedList] : Array.from({ length: p.watched }, (_, i) => i + 1);
    const nextList = list.includes(epNum) ? list.filter((n) => n !== epNum) : [...list, epNum].sort((a, b) => a - b);
    setP(d.id, { watchedList: nextList, watched: nextList.length, watchlist: false });
  };

  const addEp = (d: Drama) => {
    const cur = getP(d.id).watched;
    if (cur < d.episodes) toggleEpisode(d, cur + 1);
  };

  const toggleFolder = (id: number, folderName: string) => {
    const cur = getP(id).folders || [];
    const next = cur.includes(folderName) ? cur.filter((f) => f !== folderName) : [...cur, folderName];
    setP(id, { folders: next });
  };

  const createFolder = () => {
    const name = newFolder.trim();
    if (name && !folders.includes(name)) { setFolders([...folders, name]); setActiveFolder(name); }
    setNewFolder("");
  };

  const renameFolder = (oldName: string) => {
    const nextName = window.prompt("Nuovo nome collezione:", oldName)?.trim();
    if (!nextName || nextName === oldName || folders.includes(nextName)) return;
    setFolders((prev) => prev.map((f) => (f === oldName ? nextName : f)));
    if (activeFolder === oldName) setActiveFolder(nextName);
  };
    const openDrama = async (d: Drama) => {
    setSelected(d);
    if (d.isIt || !d.description || d.description.length < 10) return;
    try {
      const txt = d.description.slice(0, 480);
      const res = await fetch(getTransApi() + "/get?q=" + encodeURIComponent(txt) + "&langpair=en|it");
      const data = await res.json();
      const itText = data?.responseData?.translatedText;
      if (itText) {
        const updated = { ...d, description: itText, isIt: true };
        setSelected((curr) => (curr?.id === d.id ? updated : curr));
        setMyDramas((prev) => prev.map((x) => (x.id === d.id ? updated : x)));
      }
    } catch {}
  };

  const searchOnline = async (text: string) => {
    setQuery(text);
    if (text.trim().length < 2) { setWebResults([]); setStatusMsg(""); return; }
    setLoading(true); setStatusMsg("Ricerca locandine...");
    try {
      const res = await fetch(getApi() + "/search/shows?q=" + encodeURIComponent(text.trim()));
      const data = await res.json();
      const mapped: Drama[] = data.slice(0, 8).map((item: any) => ({
        id: item.show.id, title: item.show.name,
        country: formatCountry(item.show.network?.country?.name || item.show.webChannel?.country?.name || "Asia"),
        episodes: 16, image: item.show.image?.medium || "",
        description: item.show.summary ? item.show.summary.replace(/<[^>]+>/g, "") : "Drama aggiunto."
      }));
      setWebResults(mapped);
      setStatusMsg(mapped.length === 0 ? "Nessun risultato trovato." : "");
    } catch { setWebResults([]); setStatusMsg("Errore di connessione."); }
    setLoading(false);
  };

  const addToCatalog = async (d: Drama) => {
    let finalDrama = { ...d };
    try {
      const epRes = await fetch(getApi() + "/shows/" + d.id + "/episodes");
      if (epRes.ok) { const eps = await epRes.json(); if (eps.length > 0) finalDrama.episodes = eps.length; }
    } catch {}
    if (!myDramas.some((x) => x.id === finalDrama.id)) setMyDramas((prev) => [finalDrama, ...prev]);
    setP(finalDrama.id, { watchlist: true });
    setQuery(""); setWebResults([]); setStatusMsg(""); setNav("Watch");
  };

  const handleBulkImport = async () => {
    const lines = bulkText.split("\n").map((l) => l.trim()).filter(Boolean);
    if (!lines.length) return;
    setLoading(true);
    const fetched: Drama[] = [];
    for (let i = 0; i < lines.length; i++) {
      const [rawTitle, rawCountry, rawEp] = lines[i].split("|").map((s) => s.trim());
      try {
        const res = await fetch(getApi() + "/singlesearch/shows?q=" + encodeURIComponent(rawTitle));
        if (res.ok) {
          const s = await res.json();
          let epCount = Number(rawEp) || 16;
          if (!rawEp) {
            const epRes = await fetch(getApi() + "/shows/" + s.id + "/episodes");
            if (epRes.ok) { const eps = await epRes.json(); if (eps.length > 0) epCount = eps.length; }
          }
          fetched.push({ id: s.id, title: s.name, country: formatCountry(rawCountry || s.network?.country?.name || "Asia"), episodes: epCount, image: s.image?.medium || "", description: s.summary ? s.summary.replace(/<[^>]+>/g, "") : "" });
          continue;
        }
      } catch {}
      fetched.push({ id: Date.now() + i, title: rawTitle, country: rawCountry || "Corea del Sud", episodes: Number(rawEp) || 16, image: "", description: "" });
    }
    setMyDramas((prev) => [...fetched, ...prev]);
    setBulkText(""); setShowImport(false); setLoading(false); setNav("Watch");
  };

  const exportBackup = () => {
    const payload = JSON.stringify({ myDramas, tracker, folders });
    setBackupText(payload);
    navigator.clipboard?.writeText(payload);
    alert("Backup copiato negli appunti! Salvalo nelle note del telefono.");
  };

  const restoreBackup = () => {
    try {
      const data = JSON.parse(backupText);
      if (data.myDramas) setMyDramas(data.myDramas);
      if (data.tracker) setTracker(data.tracker);
      if (data.folders) setFolders(data.folders);
      alert("Lista ripristinata con successo!");
      setBackupText("");
    } catch { alert("Codice backup non valido."); }
  };

  const upNext = myDramas.filter((d) => !getP(d.id).paused && ((getP(d.id).watched > 0 && getP(d.id).watched < d.episodes) || (getP(d.id).watchlist && getP(d.id).watched === 0)));
  const totEp = myDramas.reduce((s, d) => s + getP(d.id).watched, 0);
  const doneCount = myDramas.filter((d) => getP(d.id).watched === d.episodes).length;
  const folderDramas = myDramas.filter((d) => {
    const p = getP(d.id);
    if (activeFolder === "Preferiti") return p.favorite;
    if (activeFolder === "Completati") return p.watched === d.episodes;
    if (activeFolder === "In pausa") return p.paused;
    return (p.folders || []).includes(activeFolder);
  });
    return (
    <main className="sk-app">
      <header className="sk-header">
        <div><span className="sk-badge">🌸 K-DRAMA TRACKER</span><h1>Sakura Drama</h1></div>
        <button className="sk-import-btn" onClick={() => setShowImport(true)}>+ Importa</button>
      </header>

      {nav === "Watch" && (
        <>
          <div className="sk-sec"><h2>In corso & Da vedere</h2><span>{upNext.length} serie</span></div>
          {upNext.length === 0 ? <div className="sk-empty">Vai su <strong>Cerca</strong> in basso per scoprire nuovi drama con locandina!</div> : (
            <div className="sk-list">
              {upNext.map((d) => {
                const p = getP(d.id);
                return (
                  <article className="sk-row" key={d.id} onClick={() => openDrama(d)}>
                    {d.image ? <img className="sk-thumb" src={d.image} alt={d.title} /> : <div className="sk-thumb-alt">🌸</div>}
                    <div className="sk-info">
                      <h3>{d.title}</h3>
                      <p>Ep. {p.watched + 1}/{d.episodes} · {p.platform || formatCountry(d.country)}</p>
                      <div className="sk-bar"><div className="sk-fill" style={{ width: `${Math.round((p.watched / d.episodes) * 100)}%` }} /></div>
                    </div>
                    <button className="sk-check" onClick={(e) => { e.stopPropagation(); addEp(d); }}>✓</button>
                  </article>
                );
              })}
            </div>
          )}

          <div className="sk-sec" style={{ marginTop: "22px" }}><h2>La tua libreria</h2><span>{myDramas.length} titoli</span></div>
          <div className="sk-carousel">
            {myDramas.map((d) => (
              <div className="sk-poster" key={d.id} onClick={() => openDrama(d)}>
                {d.image ? <img src={d.image} alt={d.title} /> : <div className="sk-poster-alt">🌸<span>{d.title}</span></div>}
                <strong>{d.title}</strong>
                <span>Ep. {getP(d.id).watched}/{d.episodes}</span>
              </div>
            ))}
          </div>
        </>
      )}

      {nav === "Discover" && (
        <>
          <div style={{ display: "flex", gap: "8px", marginBottom: "12px" }}>
            <input className="sk-search" style={{ marginBottom: 0 }} placeholder="Cerca titolo (es. Goblin, Vincenzo)..." value={query} onChange={(e) => searchOnline(e.target.value)} />
            <button className="sk-add-pill" onClick={() => searchOnline(query)}>Cerca</button>
          </div>
          <div style={{ display: "flex", gap: "6px", overflowX: "auto", paddingBottom: "12px" }}>
            {["Love", "Seoul", "Boys", "Queen", "King", "Secret"].map((tag) => (
              <button key={tag} className="sk-add-pill" style={{ whiteSpace: "nowrap" }} onClick={() => searchOnline(tag)}>
                {tag === "Love" ? "Romantici" : tag === "Seoul" ? "K-Drama" : tag === "Boys" ? "BL & Youth" : tag === "Queen" ? "Storici" : tag === "King" ? "Fantasy" : "Thriller"}
              </button>
            ))}
          </div>
          {statusMsg && <p className="sk-muted">{statusMsg}</p>}
          <div className="sk-list">
            {webResults.map((d) => (
              <article className="sk-row" key={d.id} onClick={() => openDrama(d)}>
                {d.image ? <img className="sk-thumb" src={d.image} alt={d.title} /> : <div className="sk-thumb-alt">🌸</div>}
                <div className="sk-info"><h3>{d.title}</h3><p>{d.country}</p></div>
                <button className="sk-add-pill" onClick={(e) => { e.stopPropagation(); addToCatalog(d); }}>+ Lista</button>
              </article>
            ))}
          </div>
        </>
      )}

      {nav === "Lists" && (
        <>
          <div style={{ display: "flex", gap: "8px", marginBottom: "16px" }}>
            <input className="sk-search" style={{ marginBottom: 0 }} placeholder="Nuova collezione (es. BL, Top Drama)..." value={newFolder} onChange={(e) => setNewFolder(e.target.value)} />
            <button className="sk-add-pill" onClick={createFolder}>+ Crea</button>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "10px", marginBottom: "18px" }}>
            {["Preferiti", "Completati", "In pausa", ...folders].map((f) => {
              const isCustom = !["Preferiti", "Completati", "In pausa"].includes(f);
              const count = myDramas.filter((d) => {
                const p = getP(d.id);
                if (f === "Preferiti") return p.favorite;
                if (f === "Completati") return p.watched === d.episodes;
                if (f === "In pausa") return p.paused;
                return (p.folders || []).includes(f);
              }).length;
              const isSel = activeFolder === f;
              return (
                <div key={f} onClick={() => setActiveFolder(f)} style={{ background: isSel ? "linear-gradient(135deg, rgba(255,117,140,0.25), rgba(255,126,179,0.12))" : "#1c1c24", border: isSel ? "1.5px solid #ff7eb3" : "1px solid rgba(255,255,255,0.06)", borderRadius: "16px", padding: "12px", cursor: "pointer" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "3px" }}>
                    <span style={{ fontSize: "0.92rem", fontWeight: 700, color: "#fff" }}>{f}</span>
                    {isCustom && (
                      <div style={{ display: "flex", gap: "6px" }} onClick={(e) => e.stopPropagation()}>
                        <button onClick={() => renameFolder(f)} style={{ background: "none", border: "none", color: "#ffb8d2", cursor: "pointer" }}>✎</button>
                        <button onClick={() => { setFolders((prev) => prev.filter((x) => x !== f)); if (activeFolder === f) setActiveFolder("Preferiti"); }} style={{ background: "none", border: "none", color: "#8e8e98", cursor: "pointer" }}>✕</button>
                      </div>
                    )}
                  </div>
                  <div style={{ fontSize: "0.76rem", color: isSel ? "#ffb8d2" : "#8e8e98" }}>{count} {count === 1 ? "titolo" : "titoli"}</div>
                </div>
              );
            })}
          </div>
          <div className="sk-sec"><h2>{activeFolder}</h2><span>{folderDramas.length} serie</span></div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "10px" }}>
            {folderDramas.map((d) => (
              <div key={d.id} onClick={() => openDrama(d)} style={{ cursor: "pointer" }}>
                {d.image ? <img src={d.image} alt={d.title} style={{ width: "100%", aspectRatio: "2/3", objectFit: "cover", borderRadius: "12px", marginBottom: "5px" }} /> : <div className="sk-poster-alt" style={{ width: "100%", height: "145px" }}><span>{d.title}</span></div>}
                <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "#f5f5f7", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{d.title}</div>
              </div>
            ))}
          </div>
        </>
      )}
            {nav === "Profile" && (
        <>
          <div className="sk-stats" style={{ marginBottom: "18px" }}>
            <div className="sk-stat"><strong>{totEp}</strong><span>Episodi visti</span></div>
            <div className="sk-stat"><strong>{doneCount}</strong><span>Completati</span></div>
            <div className="sk-stat"><strong>{totEp}h</strong><span>Ore viste</span></div>
            <div className="sk-stat"><strong>{myDramas.filter((d) => getP(d.id).favorite).length}</strong><span>Preferiti</span></div>
          </div>
          <div className="sk-empty" style={{ textAlign: "left" }}>
            <h3 style={{ color: "#fff", marginBottom: "6px" }}>Sicurezza Dati & Backup</h3>
            <p className="sk-muted">Copia il codice della tua lista per salvarlo nelle note o ripristinarlo su un altro telefono.</p>
            <button className="sk-btn-main" style={{ marginBottom: "10px" }} onClick={exportBackup}>Copia Backup Lista</button>
            <textarea className="sk-area" style={{ minHeight: "65px" }} placeholder="Incolla qui un codice backup per ripristinare..." value={backupText} onChange={(e) => setBackupText(e.target.value)} />
            {backupText && <button className="sk-add-pill" onClick={restoreBackup}>Ripristina ora</button>}
          </div>
        </>
      )}

      {showImport && (
        <div className="sk-overlay" onClick={() => setShowImport(false)}>
          <div className="sk-modal" onClick={(e) => e.stopPropagation()}>
            <h2>Importa Lista con Locandine</h2>
            <p className="sk-muted">Scrivi un titolo per riga: scarico locandina ed episodi da solo!</p>
            <textarea className="sk-area" placeholder={"Goblin\nVincenzo\nCrash Landing on You"} value={bulkText} onChange={(e) => setBulkText(e.target.value)} />
            <button className="sk-btn-main" onClick={handleBulkImport}>{loading ? "Scarico locandine..." : "Importa tutti"}</button>
          </div>
        </div>
      )}

      {selected && (
        <div className="sk-overlay" onClick={() => setSelected(null)}>
          <div className="sk-modal" onClick={(e) => e.stopPropagation()}>
            <div className="sk-m-head">
              {selected.image && <img src={selected.image} alt={selected.title} />}
              <div><h2>{selected.title}</h2><p className="sk-muted">{formatCountry(selected.country)} · {selected.episodes} ep.</p></div>
              <button className="sk-close" onClick={() => setSelected(null)}>✕</button>
            </div>
            <p className="sk-desc">{selected.description}</p>

            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginBottom: "10px" }}>
              {["Netflix", "Viki", "Prime", "Disney+"].map((plat) => (
                <button key={plat} className="sk-add-pill" style={{ background: getP(selected.id).platform === plat ? "#ff7eb3" : "#24242e", color: getP(selected.id).platform === plat ? "#121216" : "#a1a1aa", fontSize: "0.74rem", padding: "5px 10px" }} onClick={() => setP(selected.id, { platform: getP(selected.id).platform === plat ? "" : plat })}>
                  {plat}
                </button>
              ))}
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginBottom: "12px" }}>
              {folders.map((f) => {
                const inF = (getP(selected.id).folders || []).includes(f);
                return (
                  <button key={f} className="sk-add-pill" style={{ background: inF ? "#e05288" : "#24242e", color: inF ? "#fff" : "#ffb8d2", border: "1px solid rgba(255,126,179,0.3)" }} onClick={() => toggleFolder(selected.id, f)}>
                    {inF ? `✓ ${f}` : `+ ${f}`}
                  </button>
                );
              })}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(8, 1fr)", gap: "5px", marginBottom: "12px" }}>
              {Array.from({ length: selected.episodes }, (_, i) => i + 1).map((ep) => {
                const p = getP(selected.id);
                const done = p.watchedList && p.watchedList.length > 0 ? p.watchedList.includes(ep) : ep <= p.watched;
                return (
                  <button key={ep} onClick={() => toggleEpisode(selected, ep)} style={{ padding: "6px 0", borderRadius: "8px", border: "none", fontSize: "0.75rem", fontWeight: 700, background: done ? "#ff7eb3" : "#24242e", color: done ? "#121216" : "#a1a1aa", cursor: "pointer" }}>
                    {ep}
                  </button>
                );
              })}
            </div>

            <div className="sk-m-btns">
              <button onClick={() => setP(selected.id, { favorite: !getP(selected.id).favorite })}>{getP(selected.id).favorite ? "❤️" : "♡"}</button>
              <button onClick={() => setP(selected.id, { paused: !getP(selected.id).paused })}>{getP(selected.id).paused ? "▶️ Riprendi" : "⏸️ Pausa"}</button>
              <button onClick={() => { setMyDramas((p) => p.filter((x) => x.id !== selected.id)); setSelected(null); }}>🗑️</button>
            </div>
            <div className="sk-stars">
              {[1, 2, 3, 4, 5].map((s) => (
                <button key={s} className={getP(selected.id).rating >= s ? "on" : ""} onClick={() => setP(selected.id, { rating: s })}>★</button>
              ))}
            </div>
            <textarea className="sk-area" style={{ minHeight: "55px" }} placeholder="Note personali..." value={getP(selected.id).note} onChange={(e) => setP(selected.id, { note: e.target.value })} />
          </div>
        </div>
      )}

      <nav className="sk-nav">
        <button className={nav === "Watch" ? "active" : ""} onClick={() => setNav("Watch")}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
          <small>Home</small>
        </button>
        <button className={nav === "Discover" ? "active" : ""} onClick={() => setNav("Discover")}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <small>Cerca</small>
        </button>
        <button className={nav === "Lists" ? "active" : ""} onClick={() => setNav("Lists")}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>
          <small>Liste</small>
        </button>
        <button className={nav === "Profile" ? "active" : ""} onClick={() => setNav("Profile")}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
          <small>Profilo</small>
        </button>
      </nav>
    </main>
  );
}
export default App;
