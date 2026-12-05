import { useState, useEffect } from "react";
import "./App.css";

type Drama = { id: number; title: string; country: string; episodes: number; image: string; description: string; };
type Prog = { watched: number; rating: number; note: string; favorite: boolean; watchlist: boolean; };

const starterDramas: Drama[] = [
  { id: 1, title: "Crash Landing on You", country: "Coreano", episodes: 16, image: "https://tvmaze.com", description: "Una donna sudcoreana incontra un ufficiale nordcoreano dopo un incidente in parapendio." },
  { id: 2, title: "Queen of Tears", country: "Coreano", episodes: 16, image: "https://tvmaze.com", description: "Una coppia sposata affronta una crisi e riscopre il significato dell'amore." },
  { id: 3, title: "Business Proposal", country: "Coreano", episodes: 12, image: "https://tvmaze.com", description: "Un appuntamento al buio pieno di sorprese e romanticismo." },
  { id: 4, title: "True Beauty", country: "Coreano", episodes: 16, image: "https://tvmaze.com", description: "Una liceale diventa popolarissima grazie all'arte del trucco." },
  { id: 5, title: "Hidden Love", country: "Cinese", episodes: 25, image: "https://tvmaze.com", description: "Un sentimento speciale che cresce con il passare degli anni." },
  { id: 6, title: "First Love", country: "Giapponese", episodes: 9, image: "https://tvmaze.com", description: "Due persone si ritrovano dopo anni e ricordano il loro primo amore." }
];

const emptyP: Prog = { watched: 0, rating: 0, note: "", favorite: false, watchlist: false };
function App() {
  const [nav, setNav] = useState("Watch");
  const [query, setQuery] = useState("");
  const [webResults, setWebResults] = useState<Drama[]>([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<Drama | null>(null);
  const [showImport, setShowImport] = useState(false);
  const [bulkText, setBulkText] = useState("");

  const [myDramas, setMyDramas] = useState<Drama[]>(() => JSON.parse(localStorage.getItem("sakura_v2_dramas") || JSON.stringify(starterDramas)));
  const [tracker, setTracker] = useState<Record<number, Prog>>(() => JSON.parse(localStorage.getItem("sakura_v2_prog") || "{}"));

  useEffect(() => { localStorage.setItem("sakura_v2_dramas", JSON.stringify(myDramas)); }, [myDramas]);
  useEffect(() => { localStorage.setItem("sakura_v2_prog", JSON.stringify(tracker)); }, [tracker]);

  const getP = (id: number) => tracker[id] || emptyP;
  const setP = (id: number, ch: Partial<Prog>) => setTracker((prev) => ({ ...prev, [id]: { ...getP(id), ...ch } }));
  const addEp = (d: Drama) => { const cur = getP(d.id).watched; if (cur < d.episodes) setP(d.id, { watched: cur + 1, watchlist: false }); };

  const searchOnline = async (text: string) => {
    setQuery(text);
    if (text.trim().length < 2) { setWebResults([]); return; }
    setLoading(true);
    try {
      const res = await fetch(`https://tvmaze.com{encodeURIComponent(text)}`);
      const data = await res.json();
      const mapped: Drama[] = data.slice(0, 8).map((item: any) => ({
        id: item.show.id,
        title: item.show.name,
        country: item.show.network?.country?.name || item.show.webChannel?.country?.name || "Asia",
        episodes: item.show.externals?.thetvdb ? 16 : 16,
        image: item.show.image?.medium || "",
        description: item.show.summary ? item.show.summary.replace(/<[^>]+>/g, "") : "Drama aggiunto dal catalogo."
      }));
      setWebResults(mapped);
    } catch { setWebResults([]); }
    setLoading(false);
  };
    const addToCatalog = (d: Drama) => {
    if (!myDramas.some((x) => x.id === d.id)) setMyDramas((prev) => [d, ...prev]);
    setP(d.id, { watchlist: true });
    setQuery(""); setWebResults([]); setNav("Watch");
  };

  const handleBulkImport = async () => {
    const lines = bulkText.split("\n").map((l) => l.trim()).filter(Boolean);
    if (!lines.length) return;
    setLoading(true);
    const fetched: Drama[] = [];
    for (let i = 0; i < lines.length; i++) {
      const [rawTitle, rawCountry, rawEp] = lines[i].split("|").map((s) => s.trim());
      try {
        const res = await fetch(`https://tvmaze.com{encodeURIComponent(rawTitle)}`);
        if (res.ok) {
          const s = await res.json();
          fetched.push({ id: s.id || Date.now() + i, title: s.name || rawTitle, country: rawCountry || "Coreano", episodes: Number(rawEp) || 16, image: s.image?.medium || "", description: s.summary ? s.summary.replace(/<[^>]+>/g, "") : "Nella tua lista." });
          continue;
        }
      } catch {}
      fetched.push({ id: Date.now() + i, title: rawTitle, country: rawCountry || "Coreano", episodes: Number(rawEp) || 16, image: "", description: "Aggiunto alla tua lista." });
    }
    setMyDramas((prev) => [...fetched, ...prev]);
    setBulkText(""); setShowImport(false); setLoading(false);
  };

  const upNext = myDramas.filter((d) => (getP(d.id).watched > 0 && getP(d.id).watched < d.episodes) || (getP(d.id).watchlist && getP(d.id).watched === 0));
  const totEp = myDramas.reduce((s, d) => s + getP(d.id).watched, 0);
  const doneCount = myDramas.filter((d) => getP(d.id).watched === d.episodes).length;
    return (
    <main className="sk-app">
      <header className="sk-header">
        <div>
          <span className="sk-badge">🌸 K-DRAMA TRACKER</span>
          <h1>Sakura Drama</h1>
        </div>
        <button className="sk-import-btn" onClick={() => setShowImport(true)}>+ Importa</button>
      </header>

      {nav === "Watch" && (
        <>
          <div className="sk-sec"><h2>In corso & Da vedere</h2><span>{upNext.length} serie</span></div>
          {upNext.length === 0 ? <div className="sk-empty">Tocca un drama qui sotto o cercalo su <strong>Cerca</strong> per iniziare!</div> : (
            <div className="sk-list">
              {upNext.map((d) => {
                const p = getP(d.id);
                return (
                  <article className="sk-row" key={d.id} onClick={() => setSelected(d)}>
                    {d.image ? <img className="sk-thumb" src={d.image} alt={d.title} /> : <div className="sk-thumb-alt">🌸</div>}
                    <div className="sk-info">
                      <h3>{d.title}</h3>
                      <p>Ep. {p.watched + 1} di {d.episodes} · {d.country}</p>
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
              <div className="sk-poster" key={d.id} onClick={() => setSelected(d)}>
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
          <input className="sk-search" placeholder="🔎 Cerca qualsiasi drama online (es. Goblin, Vincenzo)..." value={query} onChange={(e) => searchOnline(e.target.value)} />
          {loading && <p className="sk-muted">Ricerca locandine in corso...</p>}
          <div className="sk-list">
            {(query.length >= 2 ? webResults : myDramas).map((d) => (
              <article className="sk-row" key={d.id} onClick={() => setSelected(d)}>
                {d.image ? <img className="sk-thumb" src={d.image} alt={d.title} /> : <div className="sk-thumb-alt">🌸</div>}
                <div className="sk-info"><h3>{d.title}</h3><p>{d.country} · {d.episodes} Episodi</p></div>
                <button className="sk-add-pill" onClick={(e) => { e.stopPropagation(); addToCatalog(d); }}>+ Lista</button>
              </article>
            ))}
          </div>
        </>
      )}

      {nav === "Lists" && (
        <div className="sk-list">
          {myDramas.filter((d) => getP(d.id).favorite || getP(d.id).watched === d.episodes).map((d) => (
            <article className="sk-row" key={d.id} onClick={() => setSelected(d)}>
              {d.image ? <img className="sk-thumb" src={d.image} alt={d.title} /> : <div className="sk-thumb-alt">🌸</div>}
              <div className="sk-info"><h3>{d.title} {getP(d.id).favorite ? "❤️" : ""}</h3><p>{getP(d.id).watched === d.episodes ? "✅ Completato" : `Ep. ${getP(d.id).watched}/${d.episodes}`}</p></div>
            </article>
          ))}
        </div>
      )}

      {nav === "Profile" && (
        <div className="sk-stats">
          <div className="sk-stat"><strong>{totEp}</strong><span>Episodi visti</span></div>
          <div className="sk-stat"><strong>{doneCount}</strong><span>Completati</span></div>
          <div className="sk-stat"><strong>{totEp}h</strong><span>Ore viste</span></div>
          <div className="sk-stat"><strong>{myDramas.filter((d) => getP(d.id).favorite).length}</strong><span>Preferiti</span></div>
        </div>
      )}

      {showImport && (
        <div className="sk-overlay" onClick={() => setShowImport(false)}>
          <div className="sk-modal" onClick={(e) => e.stopPropagation()}>
            <h2>📥 Importa Lista con Locandine</h2>
            <p className="sk-muted">Scrivi un titolo per riga: l'app cercherà la copertina in automatico!</p>
            <textarea className="sk-area" placeholder={"Goblin | Coreano | 16\nVincenzo | Coreano | 20\nMeteor Garden | Cinese | 49"} value={bulkText} onChange={(e) => setBulkText(e.target.value)} />
            <button className="sk-btn-main" onClick={handleBulkImport}>{loading ? "Scarico locandine..." : "✨ Importa tutti"}</button>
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
            <div className="sk-m-btns">
              <button onClick={() => setP(selected.id, { watched: Math.max(0, getP(selected.id).watched - 1) })}>-1 Ep</button>
              <button onClick={() => addEp(selected)}>+1 Ep</button>
              <button onClick={() => setP(selected.id, { watchlist: !getP(selected.id).watchlist })}>{getP(selected.id).watchlist ? "🔖" : "+ Lista"}</button>
              <button onClick={() => setP(selected.id, { favorite: !getP(selected.id).favorite })}>{getP(selected.id).favorite ? "❤️" : "♡"}</button>
            </div>
            <div className="sk-stars">
              {[1, 2, 3, 4, 5].map((s) => (
                <button key={s} className={getP(selected.id).rating >= s ? "on" : ""} onClick={() => setP(selected.id, { rating: s })}>★</button>
              ))}
            </div>
            <textarea className="sk-area" style={{ minHeight: "60px" }} placeholder="Note personali..." value={getP(selected.id).note} onChange={(e) => setP(selected.id, { note: e.target.value })} />
          </div>
        </div>
      )}

      <nav className="sk-nav">
        {[{ id: "Watch", label: "Home", ico: "🌸" }, { id: "Discover", label: "Cerca", ico: "🔎" }, { id: "Lists", label: "Liste", ico: "❤️" }, { id: "Profile", label: "Profilo", ico: "👤" }].map((t) => (
          <button key={t.id} className={nav === t.id ? "active" : ""} onClick={() => setNav(t.id)}>
            <span>{t.ico}</span><small>{t.label}</small>
          </button>
        ))}
      </nav>
    </main>
  );
}
export default App;
