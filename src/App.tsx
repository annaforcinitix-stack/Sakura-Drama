import { useState, useEffect } from "react";
import "./App.css";

type Drama = { id: number; title: string; country: string; episodes: number; emoji: string; color: string; description: string; };
type Prog = { watched: number; rating: number; note: string; favorite: boolean; watchlist: boolean; };

const initialDramas: Drama[] = [
  { id: 1, title: "Crash Landing on You", country: "Coreano", episodes: 16, emoji: "🪂", color: "linear-gradient(135deg,#ff758c,#ff7eb3)", description: "Una donna sudcoreana incontra un ufficiale nordcoreano dopo un incidente in parapendio." },
  { id: 2, title: "Queen of Tears", country: "Coreano", episodes: 16, emoji: "👑", color: "linear-gradient(135deg,#8e2de2,#4a00e0)", description: "Una coppia sposata affronta una crisi e riscopre l'amore." },
  { id: 3, title: "Business Proposal", country: "Coreano", episodes: 12, emoji: "💼", color: "linear-gradient(135deg,#f7971e,#ffd200)", description: "Un appuntamento al buio pieno di sorprese." },
  { id: 4, title: "Hidden Love", country: "Cinese", episodes: 25, emoji: "💌", color: "linear-gradient(135deg,#ee9ca7,#ffdde1)", description: "Un sentimento che cresce con il passare degli anni." },
  { id: 5, title: "Love Between Fairy and Devil", country: "Cinese", episodes: 36, emoji: "🧚‍♀️", color: "linear-gradient(135deg,#11998e,#38ef7d)", description: "Una fata e un demone in un mondo magico." },
  { id: 6, title: "First Love", country: "Giapponese", episodes: 9, emoji: "❄️", color: "linear-gradient(135deg,#2193b0,#6dd5ed)", description: "Due persone ricordano il loro primo amore." },
  { id: 7, title: "F4 Thailand", country: "Thailandese", episodes: 16, emoji: "🌹", color: "linear-gradient(135deg,#eb3349,#f45c43)", description: "Quattro ragazzi popolari dominano la scuola." },
  { id: 8, title: "2gether", country: "Thailandese", episodes: 13, emoji: "🎸", color: "linear-gradient(135deg,#cc2b5e,#753a88)", description: "Una relazione per finta diventa vera." }
];

const emptyP: Prog = { watched: 0, rating: 0, note: "", favorite: false, watchlist: false };
function App() {
  const [nav, setNav] = useState("Watch");
  const [search, setSearch] = useState("");
  const [country, setCountry] = useState("Tutti");
  const [selected, setSelected] = useState<Drama | null>(null);
  const [showImport, setShowImport] = useState(false);
  const [bulkText, setBulkText] = useState("");

  const [customDramas, setCustomDramas] = useState<Drama[]>(() => JSON.parse(localStorage.getItem("sakura_custom_dramas") || "[]"));
  const [tracker, setTracker] = useState<Record<number, Prog>>(() => JSON.parse(localStorage.getItem("sakura_tvtime_v1") || "{}"));

  useEffect(() => { localStorage.setItem("sakura_custom_dramas", JSON.stringify(customDramas)); }, [customDramas]);
  useEffect(() => { localStorage.setItem("sakura_tvtime_v1", JSON.stringify(tracker)); }, [tracker]);

  const allDramas = [...customDramas, ...initialDramas];
  const getP = (id: number) => tracker[id] || emptyP;
  const setP = (id: number, ch: Partial<Prog>) => setTracker((prev) => ({ ...prev, [id]: { ...getP(id), ...ch } }));
  const addEp = (d: Drama) => { const cur = getP(d.id).watched; if (cur < d.episodes) setP(d.id, { watched: cur + 1, watchlist: false }); };

  const handleImport = () => {
    const lines = bulkText.split("\n").map((l) => l.trim()).filter(Boolean);
    if (!lines.length) return;
    const cols = ["linear-gradient(135deg,#ff758c,#ff7eb3)", "linear-gradient(135deg,#8e2de2,#4a00e0)", "linear-gradient(135deg,#2193b0,#6dd5ed)"];
    const added = lines.map((line, i) => {
      const [t, c, e] = line.split("|").map((x) => x.trim());
      return { id: Date.now() + i, title: t, country: c || "Coreano", episodes: Number(e) || 16, emoji: "🌸", color: cols[i % cols.length], description: "Aggiunto alla tua lista." };
    });
    setCustomDramas((prev) => [...added, ...prev]);
    setBulkText(""); setShowImport(false);
  };

  const upNext = allDramas.filter((d) => (getP(d.id).watched > 0 && getP(d.id).watched < d.episodes) || (getP(d.id).watchlist && getP(d.id).watched === 0));
  const totEp = allDramas.reduce((s, d) => s + getP(d.id).watched, 0);
  const doneCount = allDramas.filter((d) => getP(d.id).watched === d.episodes).length;
  const discoverList = allDramas.filter((d) => d.title.toLowerCase().includes(search.toLowerCase()) && (country === "Tutti" || d.country === country));
    return (
    <main className="tv-app">
      <header className="tv-header">
        <span className="top-sub">Sakura Drama</span>
        <div className="top-row">
          <h1>{nav === "Watch" ? "Drama Shows" : nav}</h1>
          <button className="import-pill" onClick={() => setShowImport(true)}>+ Importa</button>
        </div>
      </header>

      {nav === "Watch" && (
        <>
          <div className="sec-head"><h2>Up next</h2><span>{upNext.length} in corso</span></div>
          {upNext.length === 0 ? <div className="empty-dark">Vai su <strong>Discover</strong> e segna il primo episodio!</div> : (
            <div className="upnext-list">
              {upNext.map((d) => {
                const p = getP(d.id); const rem = d.episodes - p.watched - 1;
                return (
                  <article className="upnext-card" key={d.id} onClick={() => setSelected(d)}>
                    <div className="sq-poster" style={{ background: d.color }}><span>{d.emoji}</span></div>
                    <div className="upnext-info">
                      <h3>{d.title}</h3>
                      <p className="ep-next">Ep. {p.watched + 1} {rem > 0 ? `+${rem}` : "(Finale)"}</p>
                      <div className="bar-row">
                        <div className="dark-bar"><div className="gold-fill" style={{ width: `${Math.round((p.watched / d.episodes) * 100)}%` }} /></div>
                        <span className="count-txt">{p.watched}/{d.episodes}</span>
                      </div>
                    </div>
                    <button className="check-circle" onClick={(e) => { e.stopPropagation(); addEp(d); }}>✓</button>
                  </article>
                );
              })}
            </div>
          )}
          <div className="sec-head" style={{ marginTop: "24px" }}><h2>Catalogo & In lista</h2><span onClick={() => setNav("Discover")}>Vedi tutti &gt;</span></div>
          <div className="poster-carousel">
            {allDramas.map((d) => (
              <div className="v-poster" key={d.id} onClick={() => setSelected(d)}>
                <div className="v-art" style={{ background: d.color }}><span className="tag-top">{d.country}</span><span className="big-emoji">{d.emoji}</span><strong className="v-title">{d.title}</strong></div>
                <p className="v-sub">Ep. {getP(d.id).watched + 1}</p>
              </div>
            ))}
          </div>
        </>
      )}
            {nav === "Discover" && (
        <>
          <input className="dark-search" placeholder="🔎 Cerca drama..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <div className="chip-row">
            {["Tutti", "Coreano", "Cinese", "Giapponese", "Thailandese"].map((c) => (
              <button key={c} className={country === c ? "active" : ""} onClick={() => setCountry(c)}>{c}</button>
            ))}
          </div>
          <div className="upnext-list">
            {discoverList.map((d) => {
              const p = getP(d.id); const done = p.watched === d.episodes;
              return (
                <article className="upnext-card" key={d.id} onClick={() => setSelected(d)}>
                  <div className="sq-poster" style={{ background: d.color }}><span>{d.emoji}</span></div>
                  <div className="upnext-info"><h3>{d.title}</h3><p className="ep-next">{d.country} · {p.watched}/{d.episodes} ep.</p></div>
                  <button className={`check-circle ${done ? "done" : ""}`} onClick={(e) => { e.stopPropagation(); addEp(d); }}>{done ? "★" : "✓"}</button>
                </article>
              );
            })}
          </div>
        </>
      )}

      {nav === "Lists" && (
        <div className="upnext-list">
          {allDramas.filter((d) => getP(d.id).favorite || getP(d.id).watched === d.episodes).map((d) => (
            <article className="upnext-card" key={d.id} onClick={() => setSelected(d)}>
              <div className="sq-poster" style={{ background: d.color }}><span>{d.emoji}</span></div>
              <div className="upnext-info"><h3>{d.title} {getP(d.id).favorite ? "❤️" : ""}</h3><p className="ep-next">Ep. {getP(d.id).watched}/{d.episodes}</p></div>
            </article>
          ))}
        </div>
      )}

      {nav === "Profile" && (
        <div className="profile-grid">
          <div className="p-card"><strong>{totEp}</strong><span>Episodi visti</span></div>
          <div className="p-card"><strong>{doneCount}</strong><span>Completati</span></div>
          <div className="p-card"><strong>{totEp}h</strong><span>Ore viste</span></div>
          <div className="p-card"><strong>{allDramas.filter((d) => getP(d.id).favorite).length}</strong><span>Preferiti</span></div>
        </div>
      )}

      {showImport && (
        <div className="dark-overlay" onClick={() => setShowImport(false)}>
          <div className="dark-modal" onClick={(e) => e.stopPropagation()}>
            <h2>📥 Importa Lista</h2>
            <textarea className="dark-area" placeholder={"True Beauty | Coreano | 16\nGoblin | Coreano | 16"} value={bulkText} onChange={(e) => setBulkText(e.target.value)} />
            <button className="gold-btn" onClick={handleImport}>Aggiungi tutti</button>
          </div>
        </div>
      )}

      {selected && (
        <div className="dark-overlay" onClick={() => setSelected(null)}>
          <div className="dark-modal" onClick={(e) => e.stopPropagation()}>
            <div className="m-top" style={{ background: selected.color }}><span>{selected.emoji}</span><button onClick={() => setSelected(null)}>✕</button></div>
            <h2>{selected.title}</h2>
            <p className="m-desc">{selected.description}</p>
            <div className="m-actions">
              <button onClick={() => setP(selected.id, { watched: Math.max(0, getP(selected.id).watched - 1) })}>-1</button>
              <button onClick={() => addEp(selected)}>+1 Ep</button>
              <button onClick={() => setP(selected.id, { watchlist: !getP(selected.id).watchlist })}>{getP(selected.id).watchlist ? "🔖" : "+ Lista"}</button>
              <button onClick={() => setP(selected.id, { favorite: !getP(selected.id).favorite })}>{getP(selected.id).favorite ? "❤️" : "♡"}</button>
            </div>
            <div className="m-stars">
              {[1, 2, 3, 4, 5].map((s) => (
                <button key={s} className={getP(selected.id).rating >= s ? "on" : ""} onClick={() => setP(selected.id, { rating: s })}>★</button>
              ))}
            </div>
            <textarea className="dark-area" style={{ minHeight: "55px" }} placeholder="Note..." value={getP(selected.id).note} onChange={(e) => setP(selected.id, { note: e.target.value })} />
          </div>
        </div>
      )}

      <nav className="bottom-bar">
        {[{ id: "Discover", icon: "🔍" }, { id: "Watch", icon: "✓" }, { id: "Lists", icon: "📚" }, { id: "Profile", icon: "🌸" }].map((item) => (
          <button key={item.id} className={nav === item.id ? "active" : ""} onClick={() => setNav(item.id)}>
            <span className="b-ico">{item.icon}</span><span>{item.id}</span>
          </button>
        ))}
      </nav>
    </main>
  );
}
export default App;
