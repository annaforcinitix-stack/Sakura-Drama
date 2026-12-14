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

export function ProfilePanel({
  cover, avatar, coverPos, setCover, setAvatar, userNick,
  isPrivateProfile, setIsPrivateProfile, totEp, doneCount,
  filmCount, folders, completedRewatches,
  setShowSettings, shareApp, catalogApi, viewingHistory, hasStory, onStoryTap,
}: ProfilePanelProps) {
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
            <h2 id="sk-profile-goals">I miei traguardi</h2>
            <ul>
              <li data-earned={totEp > 0}><SakuraIcon name="play" />Primo episodio <span>{totEp > 0 ? "Raggiunto" : "Da raggiungere"}</span></li>
              <li data-earned={doneCount + filmCount > 0}><SakuraIcon name="drama" />Primo titolo completato <span>{doneCount + filmCount > 0 ? "Raggiunto" : "Da raggiungere"}</span></li>
              <li data-earned={totEp >= 16}><SakuraIcon name="heart" />16 episodi completati <span>{totEp >= 16 ? "Raggiunto" : `${totEp}/16`}</span></li>
              <li data-earned={doneCount + filmCount >= 10}>🌸 Sakura in fiore · 10 titoli <span>{doneCount + filmCount >= 10 ? "Sbloccato" : `${doneCount + filmCount}/10`}</span></li>
              <li data-earned={doneCount + filmCount >= 50}>💎 Cuore prezioso · 50 titoli <span>{doneCount + filmCount >= 50 ? "Sbloccato" : `${doneCount + filmCount}/50`}</span></li>
              <li data-earned={doneCount + filmCount >= 100}>👑 Regina dei drama · 100 titoli <span>{doneCount + filmCount >= 100 ? "Sbloccato" : `${doneCount + filmCount}/100`}</span></li>
              <li data-earned={doneCount + filmCount >= 250}>🔒 Leggenda Sakura · 250 titoli <span>{doneCount + filmCount >= 250 ? "Sbloccato" : `${doneCount + filmCount}/250`}</span></li>
              <li data-earned={totEp >= 1000}>🌙 Mille emozioni · 1.000 episodi <span>{totEp >= 1000 ? "Sbloccato" : `${totEp}/1000`}</span></li>
              <li data-earned={totEp >= 2500}>🦋 Anima romantica · 2.500 episodi <span>{totEp >= 2500 ? "Sbloccato" : `${totEp}/2500`}</span></li>
              <li data-earned={totEp >= 5000}>🔒 Sakura eterna · 5.000 episodi <span>{totEp >= 5000 ? "Sbloccato" : `${totEp}/5000`}</span></li>
            </ul>
          </section>
        </section>
    </>
  );
}