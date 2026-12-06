import { useState, useEffect } from "react";
import "./App.css";

type Provider = { provider_name: string; logo_path: string; };
type Drama = { id: number; title: string; country: string; episodes: number; image: string; description: string; providers?: Provider[]; watchLink?: string; };
type Prog = { watched: number; watchedList?: number[]; rating: number; note: string; favorite: boolean; watchlist: boolean; paused?: boolean; platform?: string; folders?: string[]; };
type ChatMsg = { id: string; user: string; avatar?: string; ep: string; text: string; spoiler: boolean; time: string; };
type UserAcc = { uid: string; email: string; nick: string; avatar?: string; token: string; };

const emptyP: Prog = { watched: 0, watchedList: [], rating: 0, note: "", favorite: false, watchlist: false, paused: false, platform: "", folders: [] };
const TMDB_KEY = "aa42ad4e52389dea86cb075582175d0d";
const FB_KEY = "AIzaSyAHtuJf_D12AycygcMEcoQcKvpYF89nPFA";
const getTmdb = () => "https://" + ["api", "themoviedb", "org"].join(".") + "/3";
const getImg = (path: string, size = "w342") => (path ? "https://" + ["image", "tmdb", "org"].join(".") + "/t/p/" + size + path : "");
const getChatDb = () => "https://" + ["sakura-drama-chat-default-rtdb", "firebaseio", "com"].join(".");
const getAuthApi = () => "https://" + ["identitytoolkit", "googleapis", "com"].join(".") + "/v1";
const countryLabel = (arr: string[]) => {
  if (!arr || !arr.length) return "Asia";
  const c = arr[0];
  if (c === "KR") return "Corea del Sud";
  if (c === "CN") return "Cina";
  if (c === "JP") return "Giappone";
  if (c === "TH") return "Thailandia";
  if (c === "TW") return "Taiwan";
  return c;
};

function App() {
  const [nav, setNav] = useState("Watch");
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState("KR_POP");
  const [page, setPage] = useState(1);
  const [trending, setTrending] = useState<Drama[]>([]);
  const [webResults, setWebResults] = useState<Drama[]>([]);
  const [errMsg, setErrMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<Drama | null>(null);
  const [showImport, setShowImport] = useState(false);
  const [bulkText, setBulkText] = useState("");
  const [backupText, setBackupText] = useState("");
    const [user, setUser] = useState<UserAcc | null>(() => JSON.parse(localStorage.getItem("sakura_user_acc") || "null"));
  const [avatar, setAvatar] = useState<string>(() => localStorage.getItem("sakura_avatar") || "🌸");
  const [authMode, setAuthMode] = useState<"login" | "signup">("signup");
  const [authEmail, setAuthEmail] = useState("");
  const [authPass, setAuthPass] = useState("");
  const [authNick, setAuthNick] = useState("");
  const [authMsg, setAuthMsg] = useState("");

  const [chatMsgs, setChatMsgs] = useState<ChatMsg[]>([]);
  const [chatUser, setChatUser] = useState(() => localStorage.getItem("sakura_chat_user") || "");
  const [chatText, setChatText] = useState("");
  const [chatEp, setChatEp] = useState("Generale");
  const [chatSpoiler, setChatSpoiler] = useState(false);
  const [revealedIds, setRevealedIds] = useState<string[]>([]);

  const [folders, setFolders] = useState<string[]>(() => JSON.parse(localStorage.getItem("sakura_v3_folders") || '["Top Drama","BL"]'));
  const [activeFolder, setActiveFolder] = useState("Preferiti");
  const [newFolder, setNewFolder] = useState("");

  const [myDramas, setMyDramas] = useState<Drama[]>(() => JSON.parse(localStorage.getItem("sakura_v3_dramas") || "[]"));
  const [tracker, setTracker] = useState<Record<number, Prog>>(() => JSON.parse(localStorage.getItem("sakura_v3_prog") || "{}"));
    useEffect(() => { localStorage.setItem("sakura_v3_folders", JSON.stringify(folders)); }, [folders]);
  useEffect(() => { localStorage.setItem("sakura_v3_dramas", JSON.stringify(myDramas)); }, [myDramas]);
  useEffect(() => { localStorage.setItem("sakura_v3_prog", JSON.stringify(tracker)); }, [tracker]);
  useEffect(() => { localStorage.setItem("sakura_avatar", avatar); }, [avatar]);

  useEffect(() => {
    if (!user) return;
    const t = setTimeout(() => {
      fetch(getChatDb() + "/users/" + user.uid + ".json", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nick: user.nick, avatar, myDramas, tracker, folders })
      }).catch(() => {});
    }, 1000);
    return () => clearTimeout(t);
  }, [myDramas, tracker, folders, avatar, user]);

  const handleAvatarUpload = (e: any) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = 110; canvas.height = 110;
        const ctx = canvas.getContext("2d");
        ctx?.drawImage(img, 0, 0, 110, 110);
        setAvatar(canvas.toDataURL("image/jpeg", 0.72));
      };
      img.src = ev.target?.result as string;
    };
    reader.readAsDataURL(file);
  };
    const handleAuth = async () => {
    if (!authEmail.trim() || authPass.length < 6) {
      setAuthMsg("Inserisci un'email valida e una password di almeno 6 caratteri.");
      return;
    }
    setAuthMsg("Connessione...");
    const endpoint = authMode === "signup" ? "/accounts:signUp?key=" : "/accounts:signInWithPassword?key=";
    try {
      const res = await fetch(getAuthApi() + endpoint + FB_KEY, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: authEmail.trim(), password: authPass, returnSecureToken: true })
      });
      const data = await res.json();
      if (data.error) {
        const code = data.error.message || "";
        if (code.includes("EMAIL_EXISTS")) setAuthMsg("Email già registrata: passa ad Accedi.");
        else if (code.includes("INVALID_LOGIN") || code.includes("EMAIL_NOT_FOUND") || code.includes("INVALID_PASSWORD")) setAuthMsg("Email o password errati.");
        else setAuthMsg("Errore: " + code);
        return;
      }
      const nick = authNick.trim() || chatUser.trim() || authEmail.split("@")[0];
      const acc: UserAcc = { uid: data.localId, email: data.email, nick, avatar, token: data.idToken };
      if (authMode === "login") {
        const cloudRes = await fetch(getChatDb() + "/users/" + acc.uid + ".json");
        const cloud = await cloudRes.json();
        if (cloud) {
          if (cloud.nick) acc.nick = cloud.nick;
          if (cloud.avatar) setAvatar(cloud.avatar);
          if (cloud.myDramas) setMyDramas(cloud.myDramas);
          if (cloud.tracker) setTracker(cloud.tracker);
          if (cloud.folders) setFolders(cloud.folders);
        }
      }
      setUser(acc);
      setChatUser(acc.nick);
      localStorage.setItem("sakura_user_acc", JSON.stringify(acc));
      localStorage.setItem("sakura_chat_user", acc.nick);
      setAuthEmail(""); setAuthPass(""); setAuthMsg("");
    } catch { setAuthMsg("Errore di rete durante l'accesso."); }
  };

  const logoutUser = () => {
    setUser(null);
    localStorage.removeItem("sakura_user_acc");
  };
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

  const loadChat = async (dramaId: number) => {
    try {
      const res = await fetch(getChatDb() + "/chats/" + dramaId + ".json");
      const data = await res.json();
      if (!data) { setChatMsgs([]); return; }
      const list: ChatMsg[] = Object.keys(data).map((k) => ({ id: k, ...data[k] }));
      setChatMsgs(list);
    } catch { setChatMsgs([]); }
  };

  const sendChat = async () => {
    if (!selected || !chatText.trim()) return;
    const nick = user?.nick || chatUser.trim() || "Fan K-Drama";
    localStorage.setItem("sakura_chat_user", nick);
    const now = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const msg = { user: nick, avatar, ep: chatEp, text: chatText.trim(), spoiler: chatSpoiler, time: now };
    setChatText(""); setChatSpoiler(false);
    try {
      await fetch(getChatDb() + "/chats/" + selected.id + ".json", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(msg)
      });
      loadChat(selected.id);
    } catch {}
  };
    const mapTmdb = (items: any[]): Drama[] => items.map((s: any) => ({
    id: s.id,
    title: s.name || s.original_name,
    country: countryLabel(s.origin_country),
    episodes: 16,
    image: getImg(s.poster_path),
    description: s.overview || "Trama non ancora disponibile in italiano."
  }));

  const loadCategory = async (category: string, pageNum = 1) => {
    setCat(category); setQuery(""); setPage(pageNum); setLoading(true); setErrMsg("");
    const noShow = "&without_genres=10764,10767,10763,16,10751&vote_count.gte=30&first_air_date.gte=2014-01-01";
    let params = "sort_by=popularity.desc&with_origin_country=KR" + noShow;
    if (category === "KR_NEW") params = "sort_by=first_air_date.desc&vote_count.gte=15&with_origin_country=KR&without_genres=10764,10767,10763,16";
    if (category === "KR_ROM") params = "sort_by=vote_average.desc&with_origin_country=KR&with_genres=10749" + noShow;
    if (category === "CN_POP") params = "sort_by=popularity.desc&with_origin_country=CN" + noShow;
    if (category === "JP_POP") params = "sort_by=popularity.desc&with_origin_country=JP" + noShow;
    if (category === "BL_TH") params = "sort_by=popularity.desc&with_origin_country=TH|TW&vote_count.gte=10&without_genres=10764,10767,10763,16";
    try {
      const url = getTmdb() + "/discover/tv?api_key=" + TMDB_KEY + "&language=it-IT&page=" + pageNum + "&" + params;
      const res = await fetch(url);
      const data = await res.json();
      if (data.status_message) { setErrMsg(data.status_message); setLoading(false); return; }
      const mapped = mapTmdb(data.results || []);
      setWebResults((prev) => (pageNum === 1 ? mapped : [...prev, ...mapped]));
      if (category === "KR_POP" && pageNum === 1) setTrending(mapped.slice(0, 10));
    } catch { setErrMsg("Errore di rete nel caricamento TMDb."); }
    setLoading(false);
  };

  useEffect(() => { loadCategory("KR_POP", 1); }, []);

  const searchOnline = async (text: string) => {
    setQuery(text);
    if (text.trim().length < 2) { loadCategory(cat, 1); return; }
    setLoading(true); setErrMsg("");
    try {
      const url = getTmdb() + "/search/tv?api_key=" + TMDB_KEY + "&language=it-IT&query=" + encodeURIComponent(text.trim());
      const res = await fetch(url);
      const data = await res.json();
      setWebResults(mapTmdb(data.results || []));
    } catch { setErrMsg("Errore durante la ricerca."); }
    setLoading(false);
  };

  const enrichDrama = async (d: Drama): Promise<Drama> => {
    try {
      const [detRes, provRes] = await Promise.all([
        fetch(getTmdb() + "/tv/" + d.id + "?api_key=" + TMDB_KEY + "&language=it-IT"),
        fetch(getTmdb() + "/tv/" + d.id + "/watch/providers?api_key=" + TMDB_KEY)
      ]);
      let next = { ...d };
      if (detRes.ok) {
        const det = await detRes.json();
        next.episodes = det.number_of_episodes || d.episodes || 16;
        next.description = det.overview || d.description;
      }
      if (provRes.ok) {
        const prov = await provRes.json();
        const it = prov.results?.IT;
        if (it) {
          next.providers = it.flatrate || it.free || [];
          next.watchLink = it.link || "";
        }
      }
      return next;
    } catch {}
    return d;
  };
    const openDrama = async (d: Drama) => {
    setSelected(d);
    setChatEp("Generale");
    setChatSpoiler(false);
    setRevealedIds([]);
    loadChat(d.id);
    const full = await enrichDrama(d);
    setSelected((curr) => (curr?.id === d.id ? full : curr));
    setMyDramas((prev) => prev.map((x) => (x.id === d.id ? full : x)));
  };

  const addToCatalog = async (d: Drama) => {
    const full = await enrichDrama(d);
    if (!myDramas.some((x) => x.id === full.id)) setMyDramas((prev) => [full, ...prev]);
    setP(full.id, { watchlist: true });
    setNav("Watch");
  };

  const handleBulkImport = async () => {
    const lines = bulkText.split("\n").map((l) => l.trim()).filter(Boolean);
    if (!lines.length) return;
    setLoading(true);
    const fetched: Drama[] = [];
    for (let i = 0; i < lines.length; i++) {
      const [rawTitle, rawCountry, rawEp] = lines[i].split("|").map((s) => s.trim());
      try {
        const url = getTmdb() + "/search/tv?api_key=" + TMDB_KEY + "&language=it-IT&query=" + encodeURIComponent(rawTitle);
        const res = await fetch(url);
        const data = await res.json();
        if (data.results && data.results.length > 0) {
          const base = mapTmdb([data.results[0]])[0];
          const full = await enrichDrama(base);
          if (rawEp) full.episodes = Number(rawEp);
          fetched.push(full);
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
    alert("Backup copiato negli appunti!");
  };

  const restoreBackup = () => {
    try {
      const data = JSON.parse(backupText);
      if (data.myDramas) setMyDramas(data.myDramas);
      if (data.tracker) setTracker(data.tracker);
      if (data.folders) setFolders(data.folders);
      alert("Lista ripristinata!");
      setBackupText("");
    } catch { alert("Codice backup non valido."); }
  };

  const shareApp = () => {
    const link = "https://" + ["sakura-drama-tv", "vercel", "app"].join(".") + "/";
    if (navigator.share) {
      navigator.share({ title: "Sakura Drama", text: "Vieni a commentare i K-Drama con me su Sakura Drama!", url: link });
    } else {
      navigator.clipboard?.writeText(link);
      alert("Link copiato! Incollalo su WhatsApp per condividerlo.");
    }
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
        <div>
          <span className="sk-badge">{user ? `🌸 CIAO, ${user.nick.toUpperCase()}` : "🌸 K-DRAMA TRACKER"}</span>
          <h1>Sakura Drama</h1>
        </div>
        <button className="sk-import-btn" onClick={() => setShowImport(true)}>+ Importa</button>
      </header>

      {nav === "Watch" && (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "8px", marginBottom: "20px" }}>
            <div style={{ background: "#1c1c24", border: "1px solid rgba(255,255,255,0.06)", borderRadius: "14px", padding: "12px 8px", textAlign: "center" }}>
              <strong style={{ display: "block", fontSize: "1.25rem", color: "#ff7eb3" }}>{upNext.length}</strong>
              <span style={{ fontSize: "0.72rem", color: "#9a9aa6" }}>In corso</span>
            </div>
            <div style={{ background: "#1c1c24", border: "1px solid rgba(255,255,255,0.06)", borderRadius: "14px", padding: "12px 8px", textAlign: "center" }}>
              <strong style={{ display: "block", fontSize: "1.25rem", color: "#ffb8d2" }}>{totEp}</strong>
              <span style={{ fontSize: "0.72rem", color: "#9a9aa6" }}>Episodi visti</span>
            </div>
            <div style={{ background: "#1c1c24", border: "1px solid rgba(255,255,255,0.06)", borderRadius: "14px", padding: "12px 8px", textAlign: "center" }}>
              <strong style={{ display: "block", fontSize: "1.25rem", color: "#ffffff" }}>{myDramas.length}</strong>
              <span style={{ fontSize: "0.72rem", color: "#9a9aa6" }}>Libreria</span>
            </div>
          </div>

          <div className="sk-sec"><h2>In corso & Da vedere</h2><span>{upNext.length} serie</span></div>
          {upNext.length === 0 ? (
            <div style={{ background: "linear-gradient(135deg, rgba(255,117,140,0.14), rgba(28,28,36,0.9))", border: "1px solid rgba(255,126,179,0.28)", borderRadius: "18px", padding: "18px", textAlign: "center" }}>
              <p style={{ fontSize: "0.9rem", color: "#f5f5f7", fontWeight: 600, marginBottom: "6px" }}>Nessun drama iniziato al momento</p>
              <p style={{ fontSize: "0.78rem", color: "#a1a1aa", marginBottom: "12px" }}>Aggiungi una serie dai consigliati qui sotto o esplora il catalogo completo.</p>
              <button className="sk-add-pill" onClick={() => setNav("Discover")}>Esplora Catalogo</button>
            </div>
          ) : (
            <div className="sk-list">
              {upNext.map((d) => {
                const p = getP(d.id);
                return (
                  <article className="sk-row" key={d.id} onClick={() => openDrama(d)}>
                    {d.image ? <img className="sk-thumb" src={d.image} alt={d.title} /> : <div className="sk-thumb-alt">🌸</div>}
                    <div className="sk-info">
                      <h3>{d.title}</h3>
                      <p>Ep. {p.watched + 1}/{d.episodes} · {p.platform || d.country}</p>
                      <div className="sk-bar"><div className="sk-fill" style={{ width: `${Math.round((p.watched / d.episodes) * 100)}%` }} /></div>
                    </div>
                    <button className="sk-check" onClick={(e) => { e.stopPropagation(); addEp(d); }}>✓</button>
                  </article>
                );
              })}
            </div>
          )}

          {myDramas.length > 0 && (
            <>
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

          {trending.length > 0 && (
            <>
              <div className="sk-sec" style={{ marginTop: "22px" }}><h2>Tendenze K-Drama</h2><span onClick={() => setNav("Discover")} style={{ color: "#ff7eb3", cursor: "pointer" }}>Vedi tutti</span></div>
              <div className="sk-carousel">
                {trending.map((d) => (
                  <div className="sk-poster" key={d.id} onClick={() => openDrama(d)}>
                    {d.image ? <img src={d.image} alt={d.title} /> : <div className="sk-poster-alt">🌸<span>{d.title}</span></div>}
                    <strong>{d.title}</strong>
                    <span>{d.country}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </>
      )}
            {nav === "Discover" && (
        <>
          <div style={{ display: "flex", gap: "8px", marginBottom: "12px" }}>
            <input className="sk-search" style={{ marginBottom: 0 }} placeholder="Cerca K-Drama, C-Drama, BL..." value={query} onChange={(e) => searchOnline(e.target.value)} />
          </div>
          <div style={{ display: "flex", gap: "6px", overflowX: "auto", paddingBottom: "12px" }}>
            {[
              { id: "KR_POP", label: "K-Drama Top" },
              { id: "KR_NEW", label: "Nuove Uscite" },
              { id: "BL_TH", label: "BL & Thai" },
              { id: "CN_POP", label: "C-Drama" },
              { id: "JP_POP", label: "J-Drama" },
              { id: "KR_ROM", label: "Romantici" }
            ].map((t) => (
              <button key={t.id} className="sk-add-pill" style={{ whiteSpace: "nowrap", background: !query && cat === t.id ? "#ff7eb3" : "rgba(255,126,179,0.15)", color: !query && cat === t.id ? "#121216" : "#ffb8d2" }} onClick={() => loadCategory(t.id, 1)}>
                {t.label}
              </button>
            ))}
          </div>
          {errMsg && <p className="sk-muted" style={{ color: "#ff7eb3" }}>{errMsg}</p>}
          {loading && <p className="sk-muted">Caricamento catalogo in corso...</p>}
          <div className="sk-list">
            {webResults.map((d) => (
              <article className="sk-row" key={d.id} onClick={() => openDrama(d)}>
                {d.image ? <img className="sk-thumb" src={d.image} alt={d.title} /> : <div className="sk-thumb-alt">🌸</div>}
                <div className="sk-info"><h3>{d.title}</h3><p>{d.country}</p></div>
                <button className="sk-add-pill" onClick={(e) => { e.stopPropagation(); addToCatalog(d); }}>+ Lista</button>
              </article>
            ))}
          </div>
          {!query && webResults.length > 0 && (
            <button className="sk-btn-main" style={{ marginTop: "14px" }} onClick={() => loadCategory(cat, page + 1)}>
              {loading ? "Carico..." : "Carica altri drama"}
            </button>
          )}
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
          <div className="sk-empty" style={{ textAlign: "left", marginBottom: "14px", border: "1px solid rgba(255,126,179,0.3)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "14px", marginBottom: "12px" }}>
              {avatar.startsWith("data:") ? (
                <img src={avatar} alt="Avatar" style={{ width: "62px", height: "62px", borderRadius: "50%", objectFit: "cover", border: "2px solid #ff7eb3" }} />
              ) : (
                <div style={{ width: "62px", height: "62px", borderRadius: "50%", background: "#24242e", border: "2px solid #ff7eb3", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.8rem" }}>{avatar}</div>
              )}
              <div>
                <h3 style={{ color: "#fff", marginBottom: "4px" }}>{user ? user.nick : (chatUser || "Fan K-Drama")}</h3>
                <label className="sk-add-pill" style={{ display: "inline-block", fontSize: "0.74rem", padding: "5px 12px" }}>
                  Cambia Foto
                  <input type="file" accept="image/*" style={{ display: "none" }} onChange={handleAvatarUpload} />
                </label>
              </div>
            </div>
            <div style={{ display: "flex", gap: "6px", marginBottom: "14px" }}>
              {["🌸", "🫰", "🎬", "🦊", "🌙"].map((ico) => (
                <button key={ico} onClick={() => setAvatar(ico)} style={{ width: "36px", height: "36px", borderRadius: "50%", border: avatar === ico ? "2px solid #ff7eb3" : "1px solid rgba(255,255,255,0.1)", background: "#24242e", fontSize: "1.1rem", cursor: "pointer" }}>{ico}</button>
              ))}
            </div>

            {user ? (
              <>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                  <span style={{ fontSize: "0.78rem", color: "#a1a1aa" }}>{user.email}</span>
                  <span style={{ fontSize: "0.72rem", color: "#4ade80" }}>● Cloud Sync Attivo</span>
                </div>
                <button className="sk-add-pill" onClick={logoutUser}>Esci dall'account</button>
              </>
            ) : (
              <>
                <div style={{ display: "flex", gap: "6px", marginBottom: "10px" }}>
                  <button className="sk-add-pill" style={{ flex: 1, background: authMode === "signup" ? "#ff7eb3" : "#24242e", color: authMode === "signup" ? "#121216" : "#a1a1aa" }} onClick={() => setAuthMode("signup")}>Registrati</button>
                  <button className="sk-add-pill" style={{ flex: 1, background: authMode === "login" ? "#ff7eb3" : "#24242e", color: authMode === "login" ? "#121216" : "#a1a1aa" }} onClick={() => setAuthMode("login")}>Accedi</button>
                </div>
                {authMode === "signup" && (
                  <input className="sk-search" style={{ marginBottom: "8px", padding: "9px 12px" }} placeholder="Scegli il tuo Nickname..." value={authNick} onChange={(e) => setAuthNick(e.target.value)} />
                )}
                <input className="sk-search" style={{ marginBottom: "8px", padding: "9px 12px" }} type="email" placeholder="La tua Email..." value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} />
                <input className="sk-search" style={{ marginBottom: "10px", padding: "9px 12px" }} type="password" placeholder="Password (min. 6 caratteri)..." value={authPass} onChange={(e) => setAuthPass(e.target.value)} />
                {authMsg && <p className="sk-muted" style={{ color: "#ff7eb3" }}>{authMsg}</p>}
                <button className="sk-btn-main" onClick={handleAuth}>{authMode === "signup" ? "Crea Account" : "Entra ora"}</button>
              </>
            )}
          </div>

          <div className="sk-stats" style={{ marginBottom: "14px" }}>
            <div className="sk-stat"><strong>{totEp}</strong><span>Episodi visti</span></div>
            <div className="sk-stat"><strong>{doneCount}</strong><span>Completati</span></div>
            <div className="sk-stat"><strong>{totEp}h</strong><span>Ore viste</span></div>
            <div className="sk-stat"><strong>{myDramas.filter((d) => getP(d.id).favorite).length}</strong><span>Preferiti</span></div>
          </div>

          <div className="sk-empty" style={{ textAlign: "left", marginBottom: "14px" }}>
            <h3 style={{ color: "#fff", marginBottom: "6px" }}>Invita Amiche Fan</h3>
            <p className="sk-muted">Condividi il link dell'app su WhatsApp o Instagram per commentare insieme i drama!</p>
            <button className="sk-btn-main" onClick={shareApp}>Condividi Sakura Drama</button>
          </div>

          <div className="sk-empty" style={{ textAlign: "left" }}>
            <h3 style={{ color: "#fff", marginBottom: "6px" }}>Backup Manuale</h3>
            <button className="sk-btn-main" style={{ marginBottom: "10px" }} onClick={exportBackup}>Copia Backup Lista</button>
            <textarea className="sk-area" style={{ minHeight: "60px" }} placeholder="Incolla qui un codice backup..." value={backupText} onChange={(e) => setBackupText(e.target.value)} />
            {backupText && <button className="sk-add-pill" onClick={restoreBackup}>Ripristina ora</button>}
          </div>
        </>
      )}

      {showImport && (
        <div className="sk-overlay" onClick={() => setShowImport(false)}>
          <div className="sk-modal" onClick={(e) => e.stopPropagation()}>
            <h2>Importa Lista con Locandine</h2>
            <p className="sk-muted">Scrivi un titolo per riga: scarico locandina, trama italiana ed episodi!</p>
            <textarea className="sk-area" placeholder={"Goblin\nVincenzo\nCrash Landing on You"} value={bulkText} onChange={(e) => setBulkText(e.target.value)} />
            <button className="sk-btn-main" onClick={handleBulkImport}>{loading ? "Scarico catalogo..." : "Importa tutti"}</button>
          </div>
        </div>
      )}
            {selected && (
        <div className="sk-overlay" onClick={() => setSelected(null)}>
          <div className="sk-modal" onClick={(e) => e.stopPropagation()}>
            <div className="sk-m-head">
              {selected.image && <img src={selected.image} alt={selected.title} />}
              <div><h2>{selected.title}</h2><p className="sk-muted">{selected.country} · {selected.episodes} ep.</p></div>
              <button className="sk-close" onClick={() => setSelected(null)}>✕</button>
            </div>
            <p className="sk-desc">{selected.description}</p>

            <div style={{ background: "#121218", border: "1px solid rgba(255,126,179,0.22)", borderRadius: "14px", padding: "10px 12px", marginBottom: "12px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                <strong style={{ fontSize: "0.82rem", color: "#ffb8d2" }}>📺 Dove guardarlo in Italia</strong>
                {selected.watchLink && (
                  <a href={selected.watchLink} target="_blank" rel="noreferrer" style={{ fontSize: "0.74rem", color: "#ff7eb3", fontWeight: 700, textDecoration: "none" }}>
                    Apri link →
                  </a>
                )}
              </div>
              {selected.providers && selected.providers.length > 0 ? (
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  {selected.providers.map((pr) => (
                    <div key={pr.provider_name} style={{ display: "flex", alignItems: "center", gap: "6px", background: "#24242e", padding: "5px 10px", borderRadius: "10px" }}>
                      {pr.logo_path && <img src={getImg(pr.logo_path, "w92")} alt={pr.provider_name} style={{ width: "22px", height: "22px", borderRadius: "6px" }} />}
                      <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "#fff" }}>{pr.provider_name}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ fontSize: "0.76rem", color: "#9a9aa6" }}>Controlla su Viki, Netflix o segna qui sotto dove lo stai guardando:</p>
              )}
            </div>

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
            {!myDramas.some((x) => x.id === selected.id) && (
              <button className="sk-btn-main" style={{ marginBottom: "10px" }} onClick={() => { addToCatalog(selected); setSelected(null); }}>
                + Aggiungi alla mia lista
              </button>
            )}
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
            <textarea className="sk-area" style={{ minHeight: "48px" }} placeholder="Note private..." value={getP(selected.id).note} onChange={(e) => setP(selected.id, { note: e.target.value })} />
                        <div style={{ marginTop: "14px", borderTop: "1px solid rgba(255,255,255,0.08)", paddingTop: "12px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                <strong style={{ fontSize: "0.9rem", color: "#ffb8d2" }}>💬 Discussione Fan ({chatMsgs.length})</strong>
                <button onClick={() => loadChat(selected.id)} style={{ background: "none", border: "none", color: "#9a9aa6", fontSize: "0.75rem", cursor: "pointer" }}>↻ Aggiorna</button>
              </div>
              <div style={{ display: "flex", gap: "6px", marginBottom: "6px" }}>
                <input className="sk-search" style={{ marginBottom: 0, padding: "7px 10px", fontSize: "0.8rem" }} placeholder="Il tuo nickname..." value={user ? user.nick : chatUser} readOnly={!!user} onChange={(e) => setChatUser(e.target.value)} />
                <select value={chatEp} onChange={(e) => setChatEp(e.target.value)} style={{ background: "#24242e", color: "#fff", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "10px", padding: "0 8px", fontSize: "0.78rem" }}>
                  <option value="Generale">Generale</option>
                  {Array.from({ length: selected.episodes }, (_, i) => `Ep. ${i + 1}`).map((ep) => <option key={ep} value={ep}>{ep}</option>)}
                </select>
              </div>
              <div style={{ display: "flex", gap: "6px", marginBottom: "10px" }}>
                <input className="sk-search" style={{ marginBottom: 0, padding: "8px 12px", fontSize: "0.82rem" }} placeholder="Scrivi un commento..." value={chatText} onChange={(e) => setChatText(e.target.value)} />
                <button onClick={() => setChatSpoiler(!chatSpoiler)} style={{ padding: "0 10px", borderRadius: "10px", border: "1px solid rgba(255,126,179,0.4)", background: chatSpoiler ? "#e05288" : "#24242e", color: "#fff", fontSize: "0.74rem", fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap" }}>
                  {chatSpoiler ? "⚠️ Spoiler ON" : "Spoiler"}
                </button>
                <button className="sk-add-pill" onClick={sendChat}>Invia</button>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "8px", maxHeight: "200px", overflowY: "auto" }}>
                {chatMsgs.length === 0 ? <p className="sk-muted" style={{ fontSize: "0.78rem" }}>Nessun commento ancora. Scrivi il primo!</p> : chatMsgs.map((m) => {
                  const isHidden = m.spoiler && !revealedIds.includes(m.id);
                  const isMine = m.user === (user?.nick || chatUser.trim() || "Fan K-Drama");
                  const msgAv = m.avatar || "🌸";
                  return (
                    <div key={m.id} onClick={() => isHidden && setRevealedIds([...revealedIds, m.id])} style={{ background: "#121218", border: "1px solid rgba(255,255,255,0.06)", borderRadius: "12px", padding: "9px 11px", cursor: isHidden ? "pointer" : "default" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.72rem", color: "#ffb8d2", marginBottom: "4px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                          {msgAv.startsWith("data:") ? <img src={msgAv} alt="" style={{ width: "20px", height: "20px", borderRadius: "50%", objectFit: "cover" }} /> : <span>{msgAv}</span>}
                          <strong>{m.user} · {m.ep}</strong>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          <span style={{ color: "#8e8e98" }}>{m.time}</span>
                          {isMine && (
                            <>
                              <button onClick={async (e) => { e.stopPropagation(); const ed = window.prompt("Modifica commento:", m.text)?.trim(); if (ed) { await fetch(getChatDb() + "/chats/" + selected.id + "/" + m.id + ".json", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: ed }) }); loadChat(selected.id); } }} style={{ background: "none", border: "none", color: "#ffb8d2", fontSize: "0.78rem", cursor: "pointer" }}>✎</button>
                              <button onClick={async (e) => { e.stopPropagation(); await fetch(getChatDb() + "/chats/" + selected.id + "/" + m.id + ".json", { method: "DELETE" }); loadChat(selected.id); }} style={{ background: "none", border: "none", color: "#8e8e98", fontSize: "0.78rem", cursor: "pointer" }}>✕</button>
                            </>
                          )}
                        </div>
                      </div>
                      {isHidden ? (
                        <div style={{ fontSize: "0.78rem", color: "#ff7eb3", fontWeight: 600 }}>⚠️ Contiene spoiler ({m.ep}) — Tocca per leggere</div>
                      ) : (
                        <p style={{ fontSize: "0.82rem", color: "#e4e4e7", lineHeight: 1.4 }}>{m.text}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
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
