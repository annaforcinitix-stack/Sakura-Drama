import { useState, useEffect } from "react";
import "./App.css";

type Provider = { provider_name: string; logo_path: string; };
type CastMember = { name: string; profile_path: string; };
type ReviewItem = { author: string; content: string; rating?: number; };
type Drama = { id: number; title: string; country: string; episodes: number; image: string; description: string; score?: string; providers?: Provider[]; watchLink?: string; trailerKey?: string; cast?: CastMember[]; reviews?: ReviewItem[]; };
type Prog = { watched: number; watchedList?: number[]; rating: number; note: string; favorite: boolean; watchlist: boolean; paused?: boolean; folders?: string[]; };
type ChatMsg = { id: string; user: string; avatar?: string; ep: string; text: string; spoiler: boolean; time: string; };
type UserAcc = { uid: string; email: string; nick: string; avatar?: string; token: string; };

const emptyP: Prog = { watched: 0, watchedList: [], rating: 0, note: "", favorite: false, watchlist: false, paused: false, folders: [] };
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
        canvas.getContext("2d")?.drawImage(img, 0, 0, 110, 110);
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
    if (text.trim().length < 2) { if (!text.trim()) loadCategory(cat, 1); return; }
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
      const [detRes, provRes, vidRes, credRes, revRes] = await Promise.all([
        fetch(getTmdb() + "/tv/" + d.id + "?api_key=" + TMDB_KEY + "&language=it-IT"),
        fetch(getTmdb() + "/tv/" + d.id + "/watch/providers?api_key=" + TMDB_KEY),
        fetch(getTmdb() + "/tv/" + d.id + "/videos?api_key=" + TMDB_KEY),
        fetch(getTmdb() + "/tv/" + d.id + "/credits?api_key=" + TMDB_KEY),
        fetch(getTmdb() + "/tv/" + d.id + "/reviews?api_key=" + TMDB_KEY)
      ]);
      let next: any = { ...d };
      if (detRes.ok) {
        const det = await detRes.json();
        next.episodes = det.number_of_episodes || d.episodes || 16;
        next.description = det.overview || d.description;
        if (det.vote_average) next.score = Number(det.vote_average).toFixed(1);
      }
      if (provRes.ok) {
        const prov = await provRes.json();
        const it = prov.results?.IT;
        if (it) { next.providers = it.flatrate || it.free || []; next.watchLink = it.link || ""; }
      }
      if (vidRes.ok) {
        const vid = await vidRes.json();
        const tr = (vid.results || []).find((v: any) => v.site === "YouTube" && (v.type === "Trailer" || v.type === "Teaser"));
        if (tr) next.trailerKey = tr.key;
      }
      if (credRes.ok) {
        const cred = await credRes.json();
        next.cast = (cred.cast || []).slice(0, 4).map((c: any) => ({ name: c.name, profile_path: c.profile_path }));
      }
      if (revRes.ok) {
        const rev = await revRes.json();
        next.reviews = (rev.results || []).slice(0, 3).map((r: any) => ({ author: r.author, content: r.content, rating: r.author_details?.rating }));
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
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "10px", marginBottom: "20px" }}>
            <div style={{ background: "#ffffff", border: "1.5px solid #ffc2d6", borderRadius: "18px", padding: "12px 8px", textAlign: "center", boxShadow: "0 4px 12px rgba(214,51,108,0.07)" }}>
              <strong style={{ display: "block", fontSize: "1.3rem", color: "#d6336c" }}>{upNext.length}</strong>
              <span style={{ fontSize: "0.74rem", color: "#9c4668", fontWeight: 700 }}>In corso</span>
            </div>
            <div style={{ background: "#ffffff", border: "1.5px solid #ffc2d6", borderRadius: "18px", padding: "12px 8px", textAlign: "center", boxShadow: "0 4px 12px rgba(214,51,108,0.07)" }}>
              <strong style={{ display: "block", fontSize: "1.3rem", color: "#e64980" }}>{totEp}</strong>
              <span style={{ fontSize: "0.74rem", color: "#9c4668", fontWeight: 700 }}>Episodi visti</span>
            </div>
            <div style={{ background: "#ffffff", border: "1.5px solid #ffc2d6", borderRadius: "18px", padding: "12px 8px", textAlign: "center", boxShadow: "0 4px 12px rgba(214,51,108,0.07)" }}>
              <strong style={{ display: "block", fontSize: "1.3rem", color: "#4a152c" }}>{myDramas.length}</strong>
              <span style={{ fontSize: "0.74rem", color: "#9c4668", fontWeight: 700 }}>Libreria</span>
            </div>
          </div>

          <div className="sk-sec"><h2>In corso & Da vedere</h2><span>{upNext.length} serie</span></div>
          {upNext.length === 0 ? (
            <div style={{ background: "linear-gradient(135deg, #ffffff, #fff0f5)", border: "1.5px solid #ff9ec0", borderRadius: "22px", padding: "20px", textAlign: "center", boxShadow: "0 6px 18px rgba(214,51,108,0.08)" }}>
              <div style={{ fontSize: "1.6rem", marginBottom: "6px" }}>🌸</div>
              <p style={{ fontSize: "0.95rem", color: "#4a152c", fontWeight: 800, marginBottom: "5px" }}>Nessun drama iniziato al momento</p>
              <p style={{ fontSize: "0.8rem", color: "#8c526b", marginBottom: "14px" }}>Scegli una storia qui sotto o esplora il catalogo completo.</p>
              <button className="sk-add-pill" onClick={() => setNav("Discover")}>Esplora Catalogo</button>
            </div>
          ) : (
            <div className="sk-list">
              {upNext.map((d) => {
                const p = getP(d.id);
                const left = Math.max(0, d.episodes - p.watched);
                return (
                  <article className="sk-row" key={d.id} onClick={() => openDrama(d)}>
                    {d.image ? <img className="sk-thumb" src={d.image} alt={d.title} /> : <div className="sk-thumb-alt">🌸</div>}
                    <div className="sk-info">
                      <h3>{d.title}</h3>
                      <p>Ep. {p.watched + 1}/{d.episodes} · Mancano {left} ep.</p>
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
              <div className="sk-sec" style={{ marginTop: "22px" }}><h2>Tendenze K-Drama</h2><span onClick={() => setNav("Discover")} style={{ color: "#d6336c", cursor: "pointer" }}>Vedi tutti</span></div>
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
              <button key={t.id} className="sk-add-pill" style={{ whiteSpace: "nowrap", background: !query && cat === t.id ? "#d6336c" : "#ffffff", color: !query && cat === t.id ? "#ffffff" : "#d6336c", border: "1.5px solid #ff9ec0" }} onClick={() => loadCategory(t.id, 1)}>
                {t.label}
              </button>
            ))}
          </div>
          {errMsg && <p className="sk-muted" style={{ color: "#d6336c" }}>{errMsg}</p>}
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
                <div key={f} onClick={() => setActiveFolder(f)} style={{ background: isSel ? "#ffe0eb" : "#ffffff", border: isSel ? "2px solid #d6336c" : "1px solid #ffc2d6", borderRadius: "18px", padding: "12px", cursor: "pointer" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "3px" }}>
                    <span style={{ fontSize: "0.92rem", fontWeight: 800, color: "#4a152c" }}>{f}</span>
                    {isCustom && (
                      <div style={{ display: "flex", gap: "6px" }} onClick={(e) => e.stopPropagation()}>
                        <button onClick={() => renameFolder(f)} style={{ background: "none", border: "none", color: "#d6336c", cursor: "pointer" }}>✎</button>
                        <button onClick={() => { setFolders((prev) => prev.filter((x) => x !== f)); if (activeFolder === f) setActiveFolder("Preferiti"); }} style={{ background: "none", border: "none", color: "#9c4668", cursor: "pointer" }}>✕</button>
                      </div>
                    )}
                  </div>
                  <div style={{ fontSize: "0.76rem", color: "#9c4668", fontWeight: 600 }}>{count} {count === 1 ? "titolo" : "titoli"}</div>
                </div>
              );
            })}
          </div>
          <div className="sk-sec"><h2>{activeFolder}</h2><span>{folderDramas.length} serie</span></div>
          {!["Preferiti", "Completati", "In pausa"].includes(activeFolder) && myDramas.length > 0 && (
            <div style={{ background: "#ffffff", border: "1.5px solid #ffc2d6", borderRadius: "16px", padding: "10px 12px", marginBottom: "14px" }}>
              <div style={{ fontSize: "0.76rem", fontWeight: 800, color: "#d6336c", marginBottom: "8px" }}>
                + Tocca un titolo dalla tua libreria per aggiungerlo a "{activeFolder}":
              </div>
              <div style={{ display: "flex", gap: "6px", overflowX: "auto", paddingBottom: "4px" }}>
                {myDramas.map((d) => {
                  const inF = (getP(d.id).folders || []).includes(activeFolder);
                  return (
                    <button key={d.id} onClick={() => toggleFolder(d.id, activeFolder)} className="sk-add-pill" style={{ whiteSpace: "nowrap", fontSize: "0.74rem", background: inF ? "#d6336c" : "#fff0f5", color: inF ? "#ffffff" : "#4a152c", border: "1px solid #ff9ec0" }}>
                      {inF ? `✓ ${d.title}` : `+ ${d.title}`}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "10px" }}>
            {folderDramas.map((d) => (
              <div key={d.id} onClick={() => openDrama(d)} style={{ cursor: "pointer" }}>
                {d.image ? <img src={d.image} alt={d.title} style={{ width: "100%", aspectRatio: "2/3", objectFit: "cover", borderRadius: "14px", marginBottom: "5px" }} /> : <div className="sk-poster-alt" style={{ width: "100%", height: "145px" }}><span>{d.title}</span></div>}
                <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "#4a152c", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{d.title}</div>
              </div>
            ))}
          </div>
        </>
      )}
            {nav === "Profile" && (
        <>
          <div className="sk-empty" style={{ textAlign: "left", marginBottom: "14px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "14px", marginBottom: "12px" }}>
              {avatar.startsWith("data:") ? (
                <img src={avatar} alt="Avatar" style={{ width: "62px", height: "62px", borderRadius: "50%", objectFit: "cover", border: "2.5px solid #ff75a0" }} />
              ) : (
                <div style={{ width: "62px", height: "62px", borderRadius: "50%", background: "#ffe0eb", border: "2.5px solid #ff75a0", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.8rem" }}>{avatar}</div>
              )}
              <div>
                <h3 style={{ color: "#4a152c", marginBottom: "4px" }}>{user ? user.nick : (chatUser || "Fan K-Drama")}</h3>
                <label className="sk-add-pill" style={{ display: "inline-block", fontSize: "0.74rem", padding: "5px 12px" }}>
                  Cambia Foto
                  <input type="file" accept="image/*" style={{ display: "none" }} onChange={handleAvatarUpload} />
                </label>
              </div>
            </div>
            <div style={{ display: "flex", gap: "6px", marginBottom: "14px" }}>
              {["🌸", "🫰", "🎬", "🦊", "🌙"].map((ico) => (
                <button key={ico} onClick={() => setAvatar(ico)} style={{ width: "36px", height: "36px", borderRadius: "50%", border: avatar === ico ? "2px solid #d6336c" : "1.5px solid #ffb3cc", background: "#fff0f5", fontSize: "1.1rem", cursor: "pointer" }}>{ico}</button>
              ))}
            </div>

            {user ? (
              <>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                  <span style={{ fontSize: "0.78rem", color: "#9c4668" }}>{user.email}</span>
                  <span style={{ fontSize: "0.72rem", color: "#16a34a", fontWeight: 700 }}>● Cloud Sync Attivo</span>
                </div>
                <button className="sk-add-pill" onClick={logoutUser}>Esci dall'account</button>
              </>
            ) : (
              <>
                <div style={{ display: "flex", gap: "6px", marginBottom: "10px" }}>
                  <button className="sk-add-pill" style={{ flex: 1, background: authMode === "signup" ? "#d6336c" : "#ffe0eb", color: authMode === "signup" ? "#ffffff" : "#4a152c" }} onClick={() => setAuthMode("signup")}>Registrati</button>
                  <button className="sk-add-pill" style={{ flex: 1, background: authMode === "login" ? "#d6336c" : "#ffe0eb", color: authMode === "login" ? "#ffffff" : "#4a152c" }} onClick={() => setAuthMode("login")}>Accedi</button>
                </div>
                {authMode === "signup" && (
                  <input className="sk-search" style={{ marginBottom: "8px", padding: "9px 12px" }} placeholder="Scegli il tuo Nickname..." value={authNick} onChange={(e) => setAuthNick(e.target.value)} />
                )}
                <input className="sk-search" style={{ marginBottom: "8px", padding: "9px 12px" }} type="email" placeholder="La tua Email..." value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} />
                <input className="sk-search" style={{ marginBottom: "10px", padding: "9px 12px" }} type="password" placeholder="Password (min. 6 caratteri)..." value={authPass} onChange={(e) => setAuthPass(e.target.value)} />
                {authMsg && <p className="sk-muted" style={{ color: "#d6336c" }}>{authMsg}</p>}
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
            <h3 style={{ color: "#4a152c", marginBottom: "8px", fontSize: "0.95rem" }}>🌸 I tuoi Drama per Paese</h3>
            {["Corea del Sud", "Cina", "Thailandia", "Giappone"].map((cName) => {
              const cnt = myDramas.filter((d) => d.country === cName).length;
              const pct = myDramas.length ? Math.round((cnt / myDramas.length) * 100) : 0;
              return (
                <div key={cName} style={{ marginBottom: "8px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.78rem", fontWeight: 700, marginBottom: "3px" }}>
                    <span>{cName}</span><span>{cnt} ({pct}%)</span>
                  </div>
                  <div className="sk-bar"><div className="sk-fill" style={{ width: `${pct}%` }} /></div>
                </div>
              );
            })}
          </div>

          <div className="sk-empty" style={{ textAlign: "left", marginBottom: "14px" }}>
            <h3 style={{ color: "#4a152c", marginBottom: "6px", fontSize: "0.95rem" }}>Invita Amiche Fan</h3>
            <p className="sk-muted">Condividi il link dell'app su WhatsApp o Instagram per commentare insieme i drama!</p>
            <button className="sk-btn-main" onClick={shareApp}>Condividi Sakura Drama</button>
          </div>

          <div className="sk-empty" style={{ textAlign: "left" }}>
            <h3 style={{ color: "#4a152c", marginBottom: "6px", fontSize: "0.95rem" }}>Backup Manuale</h3>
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
              <div>
                <h2>{selected.title}</h2>
                <p className="sk-muted">{selected.country} · {selected.episodes} ep. {selected.score ? `· ★ ${selected.score}/10` : ""}</p>
                {selected.trailerKey && (
                  <a href={"https://" + ["www", "youtube", "com"].join(".") + "/watch?v=" + selected.trailerKey} target="_blank" rel="noreferrer" className="sk-add-pill" style={{ display: "inline-block", marginTop: "6px", textDecoration: "none", fontSize: "0.74rem" }}>
                    ▶ Guarda Trailer
                  </a>
                )}
              </div>
              <button className="sk-close" onClick={() => setSelected(null)}>✕</button>
            </div>
            <p className="sk-desc">{selected.description}</p>

            {selected.cast && selected.cast.length > 0 && (
              <div style={{ display: "flex", gap: "10px", overflowX: "auto", marginBottom: "12px", paddingBottom: "4px" }}>
                {selected.cast.map((c) => (
                  <div key={c.name} style={{ textAlign: "center", width: "64px", flexShrink: 0 }}>
                    {c.profile_path ? (
                      <img src={getImg(c.profile_path, "w185")} alt={c.name} style={{ width: "48px", height: "48px", borderRadius: "50%", objectFit: "cover", border: "1.5px solid #ff9ec0", margin: "0 auto 4px" }} />
                    ) : (
                      <div style={{ width: "48px", height: "48px", borderRadius: "50%", background: "#ffe0eb", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 4px" }}>🌸</div>
                    )}
                    <div style={{ fontSize: "0.68rem", fontWeight: 700, color: "#4a152c", lineHeight: 1.2 }}>{c.name}</div>
                  </div>
                ))}
              </div>
            )}

            <div style={{ background: "#ffffff", border: "1.5px solid #ffc2d6", borderRadius: "16px", padding: "10px 12px", marginBottom: "12px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                <strong style={{ fontSize: "0.82rem", color: "#d6336c" }}>📺 Dove guardarlo in Italia</strong>
                {selected.watchLink && (
                  <a href={selected.watchLink} target="_blank" rel="noreferrer" style={{ fontSize: "0.74rem", color: "#d6336c", fontWeight: 800, textDecoration: "none" }}>
                    Apri link →
                  </a>
                )}
              </div>
              {selected.providers && selected.providers.length > 0 ? (
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  {selected.providers.map((pr) => (
                    <div key={pr.provider_name} style={{ display: "flex", alignItems: "center", gap: "6px", background: "#fff0f5", border: "1px solid #ffb3cc", padding: "5px 10px", borderRadius: "99px" }}>
                      {pr.logo_path && <img src={getImg(pr.logo_path, "w92")} alt={pr.provider_name} style={{ width: "20px", height: "20px", borderRadius: "50%" }} />}
                      <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "#4a152c" }}>{pr.provider_name}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ fontSize: "0.76rem", color: "#9c4668" }}>Disponibilità streaming non ancora segnalata in Italia.</p>
              )}
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginBottom: "12px" }}>
              {folders.map((f) => {
                const inF = (getP(selected.id).folders || []).includes(f);
                return (
                  <button key={f} className="sk-add-pill" style={{ background: inF ? "#d6336c" : "#ffffff", color: inF ? "#ffffff" : "#d6336c", border: "1.5px solid #ff9ec0" }} onClick={() => toggleFolder(selected.id, f)}>
                    {inF ? `✓ ${f}` : `+ ${f}`}
                  </button>
                );
              })}
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
              <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "#9c4668" }}>Episodi ({getP(selected.id).watched}/{selected.episodes})</span>
              <button className="sk-add-pill" style={{ fontSize: "0.72rem", padding: "4px 10px" }} onClick={() => {
                const allDone = getP(selected.id).watched === selected.episodes;
                const nextList = allDone ? [] : Array.from({ length: selected.episodes }, (_, i) => i + 1);
                setP(selected.id, { watchedList: nextList, watched: nextList.length, watchlist: false });
              }}>
                {getP(selected.id).watched === selected.episodes ? "↺ Azzera tutti" : "✓ Segna tutti visti"}
              </button>
            </div>
                       <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "7px", marginBottom: "14px" }}>
              {Array.from({ length: selected.episodes }, (_, i) => i + 1).map((ep) => {
                const p = getP(selected.id);
                const done = p.watchedList && p.watchedList.length > 0 ? p.watchedList.includes(ep) : ep <= p.watched;
                return (
                  <button key={ep} onClick={() => toggleEpisode(selected, ep)} style={{ padding: "8px 4px", borderRadius: "99px", border: done ? "none" : "1.5px solid #ffb3cc", fontSize: "0.76rem", fontWeight: 800, background: done ? "linear-gradient(135deg, #ff75a0, #d6336c)" : "#ffffff", color: done ? "#ffffff" : "#4a152c", cursor: "pointer" }}>
                    {done ? `✓ Ep.${ep}` : `Ep. ${ep}`}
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

            {selected.reviews && selected.reviews.length > 0 && (
              <div style={{ marginTop: "12px", borderTop: "1px solid #ffc2d6", paddingTop: "12px" }}>
                <strong style={{ display: "block", fontSize: "0.88rem", color: "#d6336c", marginBottom: "8px" }}>⭐ Recensioni del pubblico</strong>
                <div style={{ display: "flex", flexDirection: "column", gap: "8px", maxHeight: "160px", overflowY: "auto" }}>
                  {selected.reviews.map((r, idx) => (
                    <div key={idx} style={{ background: "#ffffff", border: "1px solid #ffc2d6", borderRadius: "14px", padding: "9px 11px" }}>
                      <div style={{ fontSize: "0.74rem", fontWeight: 800, color: "#d6336c", marginBottom: "3px" }}>
                        {r.author} {r.rating ? `· ★ ${r.rating}/10` : ""}
                      </div>
                      <p style={{ fontSize: "0.78rem", color: "#4a152c", lineHeight: 1.4 }}>
                        {r.content.length > 220 ? r.content.slice(0, 220) + "..." : r.content}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div style={{ marginTop: "14px", borderTop: "1px solid #ffc2d6", paddingTop: "12px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                <strong style={{ fontSize: "0.9rem", color: "#d6336c" }}>💬 Discussione Fan ({chatMsgs.length})</strong>
                <button onClick={() => loadChat(selected.id)} style={{ background: "none", border: "none", color: "#9c4668", fontSize: "0.75rem", fontWeight: 700, cursor: "pointer" }}>↻ Aggiorna</button>
              </div>
              <div style={{ display: "flex", gap: "6px", marginBottom: "6px" }}>
                <input className="sk-search" style={{ marginBottom: 0, padding: "7px 10px", fontSize: "0.8rem" }} placeholder="Il tuo nickname..." value={user ? user.nick : chatUser} readOnly={!!user} onChange={(e) => setChatUser(e.target.value)} />
                <select value={chatEp} onChange={(e) => setChatEp(e.target.value)} style={{ background: "#ffffff", color: "#4a152c", border: "1.5px solid #ffb3cc", borderRadius: "12px", padding: "0 8px", fontSize: "0.78rem", fontWeight: 700 }}>
                  <option value="Generale">Generale</option>
                  {Array.from({ length: selected.episodes }, (_, i) => `Ep. ${i + 1}`).map((ep) => <option key={ep} value={ep}>{ep}</option>)}
                </select>
              </div>
              <div style={{ display: "flex", gap: "6px", marginBottom: "10px" }}>
                <input className="sk-search" style={{ marginBottom: 0, padding: "8px 12px", fontSize: "0.82rem" }} placeholder="Scrivi un commento..." value={chatText} onChange={(e) => setChatText(e.target.value)} />
                <button onClick={() => setChatSpoiler(!chatSpoiler)} style={{ padding: "0 10px", borderRadius: "12px", border: "1.5px solid #ff9ec0", background: chatSpoiler ? "#d6336c" : "#ffffff", color: chatSpoiler ? "#ffffff" : "#d6336c", fontSize: "0.74rem", fontWeight: 800, cursor: "pointer", whiteSpace: "nowrap" }}>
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
                    <div key={m.id} onClick={() => isHidden && setRevealedIds([...revealedIds, m.id])} style={{ background: "#ffffff", border: "1px solid #ffc2d6", borderRadius: "14px", padding: "9px 11px", cursor: isHidden ? "pointer" : "default" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.72rem", color: "#d6336c", marginBottom: "4px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                          {msgAv.startsWith("data:") ? <img src={msgAv} alt="" style={{ width: "20px", height: "20px", borderRadius: "50%", objectFit: "cover" }} /> : <span>{msgAv}</span>}
                          <strong>{m.user} · {m.ep}</strong>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          <span style={{ color: "#9c4668" }}>{m.time}</span>
                          {isMine && (
                            <>
                              <button onClick={async (e) => { e.stopPropagation(); const ed = window.prompt("Modifica commento:", m.text)?.trim(); if (ed) { await fetch(getChatDb() + "/chats/" + selected.id + "/" + m.id + ".json", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: ed }) }); loadChat(selected.id); } }} style={{ background: "none", border: "none", color: "#d6336c", fontSize: "0.78rem", cursor: "pointer" }}>✎</button>
                              <button onClick={async (e) => { e.stopPropagation(); await fetch(getChatDb() + "/chats/" + selected.id + "/" + m.id + ".json", { method: "DELETE" }); loadChat(selected.id); }} style={{ background: "none", border: "none", color: "#9c4668", fontSize: "0.78rem", cursor: "pointer" }}>✕</button>
                            </>
                          )}
                        </div>
                      </div>
                      {isHidden ? (
                        <div style={{ fontSize: "0.78rem", color: "#d6336c", fontWeight: 700 }}>⚠️ Contiene spoiler ({m.ep}) — Tocca per leggere</div>
                      ) : (
                        <p style={{ fontSize: "0.82rem", color: "#4a152c", lineHeight: 1.4 }}>{m.text}</p>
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
