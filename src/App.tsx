import { useState, useEffect } from "react";
import "./App.css";

type Drama = {
  id: number;
  title: string;
  country: string;
  year: string;
  genre: string;
  episodes: number;
  emoji: string;
  color: string;
  description: string;
};

type UserProgress = {
  watched: number;
  rating: number;
  note: string;
  favorite: boolean;
  watchlist: boolean;
};

const dramas: Drama[] = [
  { id: 1, title: "Crash Landing on You", country: "Coreano", year: "2019", genre: "Romantico", episodes: 16, emoji: "🪂", color: "linear-gradient(135deg,#ff9a9e,#fecfef)", description: "Una donna sudcoreana incontra un ufficiale nordcoreano dopo un incidente in parapendio." },
  { id: 2, title: "Queen of Tears", country: "Coreano", year: "2024", genre: "Romantico", episodes: 16, emoji: "👑", color: "linear-gradient(135deg,#a18cd1,#fbc2eb)", description: "Una coppia sposata affronta una crisi e riscopre il significato dell'amore." },
  { id: 3, title: "Business Proposal", country: "Coreano", year: "2022", genre: "Commedia", episodes: 12, emoji: "💼", color: "linear-gradient(135deg,#ffecd2,#fcb69f)", description: "Un appuntamento al buio si trasforma in una storia d'amore piena di sorprese." },
  { id: 4, title: "Hidden Love", country: "Cinese", year: "2023", genre: "Romantico", episodes: 25, emoji: "💌", color: "linear-gradient(135deg,#fbc2eb,#a6c1ee)", description: "Una ragazza custodisce un sentimento speciale che cresce con il passare degli anni." },
  { id: 5, title: "Love Between Fairy and Devil", country: "Cinese", year: "2022", genre: "Fantasy", episodes: 36, emoji: "🧚‍♀️", color: "linear-gradient(135deg,#d4fc79,#96e6a1)", description: "Una fata e un potente demone si incontrano in un mondo magico." },
  { id: 6, title: "First Love", country: "Giapponese", year: "2022", genre: "Romantico", episodes: 9, emoji: "❄️", color: "linear-gradient(135deg,#84fab0,#8fd3f4)", description: "Due persone si ritrovano dopo molti anni e ricordano il loro primo amore." },
  { id: 7, title: "F4 Thailand", country: "Thailandese", year: "2021", genre: "Romantico", episodes: 16, emoji: "🌹", color: "linear-gradient(135deg,#f6d365,#fda085)", description: "Una ragazza entra in una scuola dominata da quattro ragazzi molto popolari." },
  { id: 8, title: "2gether", country: "Thailandese", year: "2020", genre: "Romantico", episodes: 13, emoji: "🎸", color: "linear-gradient(135deg,#fdcbf1,#e6dee9)", description: "Una relazione nata per finta si trasforma in un sentimento autentico." }
];

const emptyProg: UserProgress = { watched: 0, rating: 0, note: "", favorite: false, watchlist: false };
function App() {
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState("Esplora");
  const [country, setCountry] = useState("Tutti");
  const [selected, setSelected] = useState<Drama | null>(null);
  const [tracker, setTracker] = useState<Record<number, UserProgress>>(() => {
    const saved = localStorage.getItem("sakura_tvtime_v1");
    return saved ? JSON.parse(saved) : {};
  });

  useEffect(() => {
    localStorage.setItem("sakura_tvtime_v1", JSON.stringify(tracker));
  }, [tracker]);

  const getP = (id: number) => tracker[id] || emptyProg;
  const setP = (id: number, ch: Partial<UserProgress>) =>
    setTracker((prev) => ({ ...prev, [id]: { ...getP(id), ...ch } }));

  const addEp = (d: Drama) => {
    const cur = getP(d.id).watched;
    if (cur < d.episodes) setP(d.id, { watched: cur + 1, watchlist: false });
  };

  const totEp = dramas.reduce((s, d) => s + getP(d.id).watched, 0);
  const doneCount = dramas.filter((d) => getP(d.id).watched === d.episodes).length;

  const filtered = dramas.filter((d) => {
    const p = getP(d.id);
    if (!d.title.toLowerCase().includes(search.toLowerCase())) return false;
    if (country !== "Tutti" && d.country !== country) return false;
    if (tab === "In corso") return p.watched > 0 && p.watched < d.episodes;
    if (tab === "Da vedere") return p.watchlist && p.watched === 0;
    if (tab === "Completati") return p.watched === d.episodes;
    if (tab === "Preferiti") return p.favorite;
    return true;
  });

  return (
    <main className="app">
      <header className="hero">
        <h1>🌸 SAKURA DRAMA</h1>
        <p>Il tuo tracker stile TV Time</p>
        <div className="stats-bar">
          <div className="stat-box"><strong>{totEp}</strong><span>Episodi</span></div>
          <div className="stat-box"><strong>{doneCount}</strong><span>Completati</span></div>
          <div className="stat-box"><strong>{totEp}h</strong><span>Ore viste</span></div>
        </div>
      </header>

      <nav className="main-tabs">
        {["Esplora", "In corso", "Da vedere", "Completati", "Preferiti"].map((t) => (
          <button key={t} className={tab === t ? "active" : ""} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </nav>

      <input className="search-input" placeholder="🔎 Cerca drama..." value={search} onChange={(e) => setSearch(e.target.value)} />

      <nav className="categories">
        {["Tutti", "Coreano", "Cinese", "Giapponese", "Thailandese"].map((c) => (
          <button key={c} className={country === c ? "active" : ""} onClick={() => setCountry(c)}>{c}</button>
        ))}
      </nav>

      <div className="drama-list">
        {filtered.map((d) => {
          const p = getP(d.id);
          const pct = Math.round((p.watched / d.episodes) * 100);
          const done = p.watched === d.episodes;
          return (
            <article className="drama-row" key={d.id} onClick={() => setSelected(d)}>
              <div className="mini-cover" style={{ background: d.color }}>
                <span>{d.emoji}</span>
              </div>
              <div className="row-info">
                <div className="row-top">
                  <h3>{d.title}</h3>
                  <button className="icon-btn" onClick={(e) => { e.stopPropagation(); setP(d.id, { favorite: !p.favorite }); }}>
                    {p.favorite ? "❤️" : "♡"}
                  </button>
                </div>
                <p className="row-meta">{d.country} · {d.genre} · {p.watched}/{d.episodes} ep. {p.rating > 0 ? "⭐".repeat(p.rating) : ""}</p>
                <div className="progress-bar"><div className="progress-fill" style={{ width: `${pct}%` }} /></div>
              </div>
              <button className={`plus-btn ${done ? "done" : ""}`} onClick={(e) => { e.stopPropagation(); addEp(d); }}>
                {done ? "✅" : "+1"}
              </button>
            </article>
          );
        })}
      </div>

      {filtered.length === 0 && <div className="empty">🌸 Nessun drama trovato in questa lista!</div>}

      {selected && (
        <div className="modal-overlay" onClick={() => setSelected(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-banner" style={{ background: selected.color }}>
              <span>{selected.emoji}</span>
              <button className="close" onClick={() => setSelected(null)}>✕</button>
            </div>
            <div className="modal-content">
              <h2>{selected.title}</h2>
              <p className="row-meta">{selected.country} · {selected.year} · {selected.episodes} Episodi</p>
              <p className="desc">{selected.description}</p>
              <div className="modal-box">
                <label>Episodi: <strong>{getP(selected.id).watched} / {selected.episodes}</strong></label>
                <div className="ep-controls">
                  <button onClick={() => setP(selected.id, { watched: Math.max(0, getP(selected.id).watched - 1) })}>-1</button>
                  <button onClick={() => addEp(selected)}>+1 Ep</button>
                  <button onClick={() => setP(selected.id, { watched: selected.episodes })}>Tutti</button>
                  <button onClick={() => setP(selected.id, { watchlist: !getP(selected.id).watchlist })}>
                    {getP(selected.id).watchlist ? "🔖 In lista" : "+ Lista"}
                  </button>
                </div>
                <label>Voto:</label>
                <div className="stars">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button key={s} className={getP(selected.id).rating >= s ? "star active" : "star"} onClick={() => setP(selected.id, { rating: s })}>★</button>
                  ))}
                </div>
                <textarea placeholder="Note personali..." value={getP(selected.id).note} onChange={(e) => setP(selected.id, { note: e.target.value })} />
              </div>
              <button className="modal-fav" onClick={() => setP(selected.id, { favorite: !getP(selected.id).favorite })}>
                {getP(selected.id).favorite ? "❤️ Nei preferiti" : "♡ Aggiungi ai preferiti"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default App;
