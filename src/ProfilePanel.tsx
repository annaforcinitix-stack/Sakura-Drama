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
  installApp: () => Promise<void>;
  catalogApi: ReturnType<typeof createCatalogApi>;
  viewingHistory: { id: number; hasSavedGenres: boolean; completed: boolean; episodes: number[] }[];
};

export function ProfilePanel({
  cover, avatar, coverPos, setCoverPos, setCover, setAvatar, userNick,
  isPrivateProfile, setIsPrivateProfile, totEp, doneCount,
  filmCount, folders, completedRewatches,
  setShowSettings, installApp, catalogApi, viewingHistory,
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
          outputWidth={crop.kind === "avatar" ? 360 : 960}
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
                {<button type="button" className="sk-add-pill" aria-label="Sposta copertina" onClick={() => {
                  const next = coverPos === "50%" ? "15%" : coverPos === "15%" ? "85%" : "50%";
                  setCoverPos(next);
                  localStorage.setItem("sakura_cover_pos", next);
                }}>↕ Sposta</button>}
              </div>
            </div>
            <div className="sk-profile-identity">
              <div className="sk-profile-avatar"><img src={avatar || "/sakura-su-192.png"} alt="" /></div>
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
            <button type="button" onClick={() => void installApp()}><span aria-hidden="true">📲</span>Installa app<span aria-hidden="true">›</span></button>
            
            
            <button type="button" onClick={() => setShowSettings(true)}><SakuraIcon name="profile" />Impostazioni<span aria-hidden="true">›</span></button>
          </div>
          <ProfileStatistics filmCount={filmCount} loadMetadata={catalogApi.viewingMetadata} history={viewingHistory} />
          <section className="sk-profile-goals" aria-labelledby="sk-profile-goals">
            <h2 id="sk-profile-goals">I miei traguardi</h2>
            <ul>
              <li data-earned={totEp > 0}><SakuraIcon name="play" />Primo episodio <span>{totEp > 0 ? "Raggiunto" : "Da raggiungere"}</span></li>
              <li data-earned={doneCount + filmCount > 0}><SakuraIcon name="drama" />Primo titolo completato <span>{doneCount + filmCount > 0 ? "Raggiunto" : "Da raggiungere"}</span></li>
              <li data-earned={totEp >= 16}><SakuraIcon name="heart" />16 episodi completati <span>{totEp >= 16 ? "Raggiunto" : `${totEp}/16`}</span></li>
            </ul>
          </section>
        </section>
    </>
  );
}