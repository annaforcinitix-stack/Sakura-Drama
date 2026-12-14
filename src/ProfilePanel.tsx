import { useState } from "react";
import type { ChangeEvent, Dispatch, SetStateAction } from "react";
import { ImageCropper } from "./ImageCropper";
import type { createCatalogApi } from "./catalogData";
import { ProfileStatistics } from "./ProfileStatistics";
import { SakuraIcon } from "./SakuraHome";

type ProfilePanelProps = {
  cover: string;
  coverPos: string;
  setCoverPos: Dispatch<SetStateAction<string>>;
  handleCoverUpload: (event: ChangeEvent<HTMLInputElement>) => void;
  setCover: Dispatch<SetStateAction<string>>;
  setAvatar: Dispatch<SetStateAction<string>>;
  avatar: string;
  userNick: string;
  handleAvatarUpload: (event: ChangeEvent<HTMLInputElement>) => void;
  isPrivateProfile: boolean;
  setIsPrivateProfile: Dispatch<SetStateAction<boolean>>;
  totEp: number;
  doneCount: number;
  filmCount: number;
  folders: string[];
  completedRewatches: number;
  setActiveFolder: Dispatch<SetStateAction<string>>;
  navigate: (page: any) => void;
  setShowSettings: Dispatch<SetStateAction<boolean>>;
  shareApp: () => void;
  catalogApi: ReturnType<typeof createCatalogApi>;
  viewingHistory: { id: number; hasSavedGenres: boolean; completed: boolean; episodes: number[] }[];
  hasStory: boolean;
  onStoryTap: () => void;
};

const goals = [
  { title: "Primo episodio", target: 1, unit: "episodi", icon: "play" },
  { title: "Primo titolo completato", target: 1, unit: "titoli", icon: "drama" },
  { title: "16 episodi completati", target: 16, unit: "episodi", icon: "heart" },
  { title: "Sakura in fiore", target: 10, unit: "titoli", symbol: "🌸" },
  { title: "Cuore prezioso", target: 50, unit: "titoli", symbol: "💎" },
  { title: "Regina dei drama", target: 100, unit: "titoli", symbol: "👑" },
  { title: "Leggenda Sakura", target: 250, unit: "titoli", symbol: "🏆" },
  { title: "Mille emozioni", target: 1000, unit: "episodi", symbol: "🌙" },
  { title: "Anima romantica", target: 2500, unit: "episodi", symbol: "🦋" },
  { title: "Sakura eterna", target: 5000, unit: "episodi", symbol: "✨" },
] as const;

const goalNumber = new Intl.NumberFormat("it-IT");

export function ProfilePanel({
  cover, avatar, coverPos, setCover, setAvatar, userNick,
  isPrivateProfile, setIsPrivateProfile, totEp, doneCount,
  filmCount, folders, completedRewatches,
  setShowSettings, shareApp, catalogApi, viewingHistory, hasStory, onStoryTap,
}: ProfilePanelProps) {
  const progress = goals.map((goal) => ({
    ...goal,
    value: goal.unit === "titoli" ? doneCount + filmCount : totEp,
  }));
  const unlocked = progress.filter(({ value, target }) => value >= target);
  const upcoming = progress.filter(({ value, target }) => value < target);
  const [crop, setCrop] = useState<{ kind: "avatar" | "cover"; file: File } | null>(null);
  const pick = (kind: "avatar" | "cover") => (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (f) setCrop({ kind, file: f });
  };
  return (
    <>
      {crop && (
        <ImageCropper
          file={crop.file}
          title={crop.kind === "avatar" ? "Foto profilo" : "Copertina"}
          aspect={crop.kind === "avatar" ? 1 : 2.4}
          round={crop.kind === "avatar"}
          outputWidth={crop.kind === "avatar" ? 720 : 1200}
          onCancel={() => setCrop(null)}
          onSave={(url) => { if (crop.kind === "avatar") setAvatar(url); else setCover(url); setCrop(null); }}
        />
      )}
        <section className="sk-profile-page" aria-labelledby="sk-profile-name">
          <div className="sk-profile-card">
            <div className="sk-profile-cover">
              <img src={cover || "/sakura-community.webp"} alt="" style={{ objectPosition: `center ${coverPos}` }} />
              <div className="sk-profile-cover-actions">
                <label className="sk-profile-upload">Cambia copertina
                  <input type="file" accept="image/*" aria-label="Cambia copertina" onChange={pick("cover")} />
                </label>
                <button type="button" className="sk-add-pill" onClick={() => setCover("")}>🌸 Sfondo tempio</button>
              </div>
            </div>
            <div className="sk-profile-identity">
              <button type="button" className={`sk-profile-avatar sk-story-ring${hasStory ? " has-story" : ""}`} onClick={onStoryTap} aria-label={hasStory ? "Guarda la tua storia" : "Aggiungi una storia"}><img src={avatar || "/sakura-su-192.png"} alt="" />{!hasStory && <span className="sk-story-plus">+</span>}</button>
              <h1 id="sk-profile-name">{userNick}</h1>
              <p>@{userNick.toLocaleLowerCase("it").replace(/\s+/g, "")}</p>
              <div className="sk-profile-photo-actions">
                <label className="sk-profile-upload">Cambia foto
                  <input type="file" accept="image/*" aria-label="Cambia foto" onChange={pick("avatar")} />
                </label>
                <button type="button" className="sk-add-pill" aria-pressed={isPrivateProfile}
                  onClick={() => setIsPrivateProfile(!isPrivateProfile)}>{isPrivateProfile ? "Profilo privato" : "Profilo pubblico"}</button>
              </div>
            </div>
            <div className="sk-profile-progress">
              <div><strong>Livello {Math.floor(totEp / 16) + 1} · Sakura Fan</strong><span>{totEp % 16}/16 ep.</span></div>
              <progress max={16} value={totEp % 16} aria-label="Avanzamento al prossimo livello" />
              <small className="sk-muted">Un livello ogni 16 episodi segnati come visti.</small>
            </div>
          </div>
          <section className="sk-profile-journey" aria-labelledby="sk-journey-title">
            <h2 id="sk-journey-title">Il mio viaggio</h2>
            <dl className="sk-profile-stats">
              <div><dt>Titoli completati</dt><dd>{doneCount + filmCount}</dd></div>
              <div><dt>Episodi visti</dt><dd>{totEp}</dd></div>
              <div><dt>Liste personali</dt><dd>{folders.length}</dd></div>
            </dl>
            {completedRewatches > 0 && <p className="sk-muted">Rewatch completati · {completedRewatches}</p>}
          </section>
          <div className="sk-profile-links" role="group" aria-label="Sezioni del profilo">
            <button type="button" onClick={() => shareApp()}><span aria-hidden="true">💌</span>Condividi con le amiche<span aria-hidden="true">›</span></button>
            
            
            <button type="button" onClick={() => setShowSettings(true)}><SakuraIcon name="profile" />Impostazioni<span aria-hidden="true">›</span></button>
          </div>
          <ProfileStatistics filmCount={filmCount} loadMetadata={catalogApi.viewingMetadata} history={viewingHistory} />
          <section className="sk-profile-goals" aria-labelledby="sk-profile-goals">
            <header>
              <h2 id="sk-profile-goals">I miei traguardi</h2>
              <span>{unlocked.length} su {goals.length} sbloccati</span>
            </header>
            {upcoming.length > 0 && <>
              <h3>Da sbloccare</h3>
              <ul className="sk-goal-progress">
                {upcoming.map(({ title, value, target, unit }) => (
                  <li key={title}>
                    <strong>{title}</strong>
                    <span>{goalNumber.format(value)} / {goalNumber.format(target)} {unit}</span>
                    <progress value={value} max={target} aria-label={title} />
                  </li>
                ))}
              </ul>
            </>}
            {unlocked.length > 0 && <details className="sk-goal-album" open={upcoming.length === 0 || undefined}>
              <summary>Medaglie sbloccate ({unlocked.length})</summary>
              <ul>
                {unlocked.map((goal) => (
                  <li key={goal.title}>
                    <span className="sk-goal-medal" aria-hidden="true">
                      {"icon" in goal ? <SakuraIcon name={goal.icon} /> : goal.symbol}
                    </span>
                    <strong>{goal.title}</strong>
                  </li>
                ))}
              </ul>
            </details>}
          </section>
        </section>
    </>
  );
}