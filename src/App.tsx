import { useState, useEffect } from "react";
import "./App.css";

type Drama = {
  id: number;
  title: string;
  country: string;
  year: string;
  genre: string;
  episodes: number;
  description: string;
  image: string;
};

type UserProgress = {
  watched: number;
  rating: number;
  note: string;
  favorite: boolean;
  watchlist: boolean;
};

const dramas: Drama[] = [
  {
    id: 1,
    title: "Crash Landing on You",
    country: "Coreano",
    year: "2019",
    genre: "Romantico",
    episodes: 16,
    description: "Una donna sudcoreana incontra un ufficiale nordcoreano dopo un incidente in parapendio. Una storia d'amore emozionante.",
    image: "https://unsplash.com"
  },
  {
    id: 2,
    title: "Queen of Tears",
    country: "Coreano",
    year: "2024",
    genre: "Romantico",
    episodes: 16,
    description: "Una coppia sposata affronta una crisi e riscopre il significato dell'amore.",
    image: "https://unsplash.com"
  },
  {
    id: 3,
    title: "Business Proposal",
    country: "Coreano",
    year: "2022",
    genre: "Commedia",
    episodes: 12,
    description: "Un appuntamento al buio si trasforma in una storia d'amore piena di sorprese.",
    image: "https://unsplash.com"
  },
  {
    id: 4,
    title: "Hidden Love",
    country: "Cinese",
    year: "2023",
    genre: "Romantico",
    episodes: 25,
    description: "Una ragazza custodisce un sentimento speciale che cresce con il passare degli anni.",
    image: "https://unsplash.com"
  },
  {
    id: 5,
    title: "Love Between Fairy and Devil",
    country: "Cinese",
    year: "2022",
    genre: "Fantasy",
    episodes: 36,
    description: "Una fata e un potente demone si incontrano in un mondo magico.",
    image: "https://unsplash.com"
  },
  {
    id: 6,
    title: "First Love",
    country: "Giapponese",
    year: "2022",
    genre: "Romantico",
    episodes: 9,
    description: "Due persone si ritrovano dopo molti anni e ricordano il loro primo amore.",
    image: "https://unsplash.com"
  },
  {
    id: 7,
    title: "F4 Thailand",
    country: "Thailandese",
    year: "2021",
    genre: "Romantico",
    episodes: 16,
    description: "Una ragazza entra in una scuola dominata da quattro ragazzi molto popolari.",
    image: "https://unsplash.com"
  },
  {
    id: 8,
    title: "2gether",
    country: "Thailandese",
    year: "2020",
    genre: "Romantico",
    episodes: 13,
    description: "Una relazione nata per finta si trasforma in un sentimento autentico.",
    image: "https://unsplash.com"
  }
];
const defaultProgress: UserProgress = {
  watched: 0,
  rating: 0,
  note: "",
  favorite: false,
  watchlist: false
};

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

  function getProgress(id: number): UserProgress {
    return tracker[id] || defaultProgress;
  }

  function updateProgress(id: number, changes: Partial<UserProgress>) {
    setTracker((prev) => ({
      ...prev,
      [id]: { ...getProgress(id), ...changes }
    }));
  }

  function addEpisode(drama: Drama) {
    const current = getProgress(drama.id).watched;
    if (current < drama.episodes) {
      updateProgress(drama.id, { watched: current + 1, watchlist: false });
    }
  }

  const totalWatchedEpisodes = dramas.reduce(
    (sum, d) => sum + getProgress(d.id).watched,
    0
  );
  const completedCount = dramas.filter(
    (d) => getProgress(d.id).watched === d.episodes
  ).length;

  const filtered = dramas.filter((drama) => {
    const p = getProgress(drama.id);
    const matchesSearch = drama.title.toLowerCase().includes(search.toLowerCase());
    const matchesCountry = country === "Tutti" || drama.country === country;
    if (!matchesSearch || !matchesCountry) return false;
    if (tab === "In corso") return p.watched > 0 && p.watched < drama.episodes;
    if (tab === "Da vedere") return p.watchlist && p.watched === 0;
    if (tab === "Completati") return p.watched === drama.episodes;
    if (tab === "Preferiti") return p.favorite;
    return true;
  });

  return (
    <main className="app">
      <header className="hero">
        <div className="sakura">🌸</div>
        <h1>SAKURA DRAMA</h1>
        <p>Il tuo tracker personalizzato stile TV Time</p>
        <div className="stats-bar">
          <div className="stat-box">
            <strong>{totalWatchedEpisodes}</strong>
            <span>Episodi visti</span>
          </div>
          <div className="stat-box">
            <strong>{completedCount}</strong>
            <span>Completati</span>
          </div>
          <div className="stat-box">
            <strong>{totalWatchedEpisodes}h</strong>
            <span>Ore di drama</span>
          </div>
        </div>
      </header>

      <nav className="main-tabs">
        {["Esplora", "In corso", "Da vedere", "Completati", "Preferiti"].map((item) => (
          <button
            key={item}
            className={tab === item ? "active" : ""}
            onClick={() => setTab(item)}
          >
            {item === "In corso" && "▶️ "}
            {item === "Da vedere" && "🔖 "}
            {item === "Completati" && "✅ "}
            {item === "Preferiti" && "❤️ "}
            {item === "Esplora" && "🌸 "}
            {item}
          </button>
        ))}
      </nav>
            <section className="search-section">
        <input
          type="text"
          placeholder="🔎 Cerca titolo drama..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </section>

      <nav className="categories">
        {["Tutti", "Coreano", "Cinese", "Giapponese", "Thailandese"].map((item) => (
          <button
            key={item}
            className={country === item ? "active" : ""}
            onClick={() => setCountry(item)}
          >
            {item}
          </button>
        ))}
      </nav>

      <section className="catalog-section">
        <div className="section-title">
          <div>
            <h2>{tab}</h2>
            <p>Segna gli episodi visti con +1</p>
          </div>
          <span>{filtered.length} titoli</span>
        </div>

        <div className="drama-grid">
          {filtered.map((drama) => {
            const p = getProgress(drama.id);
            const percent = Math.round((p.watched / drama.episodes) * 100);
            const isCompleted = p.watched === drama.episodes;

            return (
              <article
                className="drama-card"
                key={drama.id}
                onClick={() => setSelected(drama)}
              >
                <div className="poster">
                  <img src={drama.image} alt={drama.title} />
                  <button
                    className="favorite"
                    aria-label="Preferiti"
                    onClick={(e) => {
                      e.stopPropagation();
                      updateProgress(drama.id, { favorite: !p.favorite });
                    }}
                  >
                    {p.favorite ? "❤️" : "♡"}
                  </button>
                  <button
                    className="watchlist-btn"
                    aria-label="Da vedere"
                    onClick={(e) => {
                      e.stopPropagation();
                      updateProgress(drama.id, { watchlist: !p.watchlist });
                    }}
                  >
                    {p.watchlist ? "🔖" : "+ Lista"}
                  </button>
                  <span className="country-tag">{drama.country}</span>
                </div>

                <div className="card-info">
                  <h3>{drama.title}</h3>
                  <p>
                    {drama.genre} · {drama.year}
                    {p.rating > 0 ? ` · ${"⭐".repeat(p.rating)}` : ""}
                  </p>

                  <div className="progress-wrapper">
                    <div className="progress-labels">
                      <span>
                        {isCompleted ? "✅ Completato" : `Ep. ${p.watched} / ${drama.episodes}`}
                      </span>
                      <span>{percent}%</span>
                    </div>
                    <div className="progress-bar">
                      <div className="progress-fill" style={{ width: `${percent}%` }} />
                    </div>
                  </div>

                  <button
                    className={`details-button ${isCompleted ? "done" : ""}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      addEpisode(drama);
                    }}
                  >
                    {isCompleted ? "🎉 Finito!" : `+1 Episodio (Ep. ${p.watched + 1})`}
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {filtered.length === 0 && (
          <div className="empty">
            <span>🌸</span>
            <h3>Nessun drama in questa sezione</h3>
            <p>Esplora il catalogo e aggiungi serie alle tue liste!</p>
          </div>
        )}
      </section>

      {selected && (
        <div className="modal-overlay" onClick={() => setSelected(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <button className="close" onClick={() => setSelected(null)}>✕</button>
            <img src={selected.image} alt={selected.title} />
            <div className="modal-content">
              <span className="country-tag">{selected.country}</span>
              <h2>{selected.title}</h2>
              <p>{selected.genre} · {selected.year} · {selected.episodes} Episodi</p>
              <p className="description">{selected.description}</p>

              <div className="modal-tracker-box">
                <label>Episodi visti: <strong>{getProgress(selected.id).watched} / {selected.episodes}</strong></label>
                <div className="ep-controls">
                  <button onClick={() => updateProgress(selected.id, { watched: Math.max(0, getProgress(selected.id).watched - 1) })}>-1</button>
                  <button onClick={() => addEpisode(selected)}>+1 Episodio</button>
                  <button onClick={() => updateProgress(selected.id, { watched: selected.episodes })}>Segna tutti</button>
                </div>

                <label>Il tuo voto:</label>
                <div className="star-rating">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      className={getProgress(selected.id).rating >= star ? "star active" : "star"}
                      onClick={() => updateProgress(selected.id, { rating: star })}
                    >
                      ★
                    </button>
                  ))}
                </div>

                <label>Le tue note:</label>
                <textarea
                  placeholder="Scrivi un pensiero su questo drama..."
                  value={getProgress(selected.id).note}
                  onChange={(e) => updateProgress(selected.id, { note: e.target.value })}
                />
              </div>

              <button
                className="modal-favorite"
                onClick={() => updateProgress(selected.id, { favorite: !getProgress(selected.id).favorite })}
              >
                {getProgress(selected.id).favorite ? "❤️ Rimuovi dai preferiti" : "♡ Aggiungi ai preferiti"}
              </button>
            </div>
          </div>
        </div>
      )}

      <footer>
        <div>🌸 SAKURA DRAMA TRACKER 🌸</div>
        <p>I tuoi progressi restano salvati automaticamente su questo dispositivo</p>
      </footer>
    </main>
  );
}

export default App;
