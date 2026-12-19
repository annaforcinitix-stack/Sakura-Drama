import { CollectionBackup } from "./CollectionBackup";
import { TaggedText } from "./Tagging";
import { platforms } from "./catalogData";

type StorySettingsPanelProps = Record<string, any>;

export function StorySettingsPanel(props: StorySettingsPanelProps) {
  const storyName = typeof props.viewingStory?.nick === "string" && props.viewingStory.nick.trim() ? props.viewingStory.nick : "Amica Sakura";
  const storyAvatar = typeof props.viewingStory?.avatar === "string" ? props.viewingStory.avatar : "";
  const { authEmail, authMode, authMsg, authNick, authPass, automaticReviewTranslation, canInstallApp, confirmAction, deleteAccount, folders, getP, handleAuth, handleResetPassword, installApp, lastProfileSync, listStyle, logoutUser, myDramas, online, openDrama, personal, preferredPlatforms, profileReady, profileSyncState, reactToStory, reading, restoreCollection, secretFolders, setAuthEmail, setAuthMode, setAuthNick, setAuthPass, setAutomaticReviewTranslation, setMyDramas, setProfileSyncRetry, setReading, setRevealedIds, setShowImport, setShowPass, setShowPrivacy, setShowSettings, setSpoilerPreference, setTheme, setTitleLanguage, setTracker, setViewingStory, showPass, showSettings, spoilerPreferenceKey, strictSpoilers, theme, titleLanguage, toStart, togglePreferredPlatform, tracker, user, viewingStory, watchedFilms, communityUsers = [], setViewingProfile } = props;
  return (
    <>
      {viewingStory && (
        <div className="sk-overlay" style={{ zIndex: 10030, background: "rgba(18, 10, 14, 0.94)" }}>
          <div className="sk-modal" style={{ background: "transparent", border: "none", color: "#ffffff", display: "flex", flexDirection: "column", justifyContent: "space-between", height: "100%" }}>
            <div>
              <div style={{ height: "4px", background: "rgba(255,255,255,0.25)", borderRadius: "99px", overflow: "hidden", marginBottom: "14px" }}>
                <div style={{ height: "100%", width: "100%", background: "#ff6b9d" }} />
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  {storyAvatar.startsWith("data:") ? (
                    <img src={storyAvatar} alt="" style={{ width: "38px", height: "38px", borderRadius: "50%", objectFit: "cover", border: "2px solid #ff6b9d" }} />
                  ) : (
                    <div style={{ width: "38px", height: "38px", borderRadius: "50%", background: "#e63973", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900 }}>
                      {storyName.slice(0, 1).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <strong style={{ display: "block", fontSize: "0.92rem", color: "#ffffff" }}>{storyName}</strong>
                    <span style={{ fontSize: "0.72rem", color: "#fbcfe8" }}>{viewingStory.story.epText}</span>
                  </div>
                </div>
                <button type="button" aria-label="Chiudi storia" onClick={() => setViewingStory(null)} style={{ background: "rgba(255,255,255,0.18)", border: "none", color: "#ffffff", width: "36px", height: "36px", borderRadius: "50%", fontSize: "1rem", fontWeight: 900, cursor: "pointer" }}>
                  ✕
                </button>
              </div>
            </div>

            <div style={{ textAlign: "center", margin: "auto 0" }}>
              {viewingStory.story.dramaImage && (
                <img
                  src={viewingStory.story.dramaImage}
                  alt={viewingStory.story.dramaTitle}
                  onClick={() => {
                    const found = myDramas.find((x: any) => x.id === viewingStory.story.dramaId);
                    setViewingStory(null);
                    if (found) openDrama(found);
                  }}
                  style={{ width: "210px", maxHeight: "300px", objectFit: "cover", borderRadius: "20px", border: "3px solid #ff85a1", boxShadow: "0 14px 36px rgba(230,57,115,0.45)", margin: "0 auto 14px", cursor: "pointer" }}
                />
              )}
              <div style={{ display: "inline-block", background: "#e63973", color: "#ffffff", padding: "4px 12px", borderRadius: "99px", fontSize: "0.74rem", fontWeight: 900, marginBottom: "6px" }}>
                {viewingStory.story.dramaTitle}
              </div>
              <p style={{ fontSize: "1.02rem", fontWeight: 700, color: "#ffffff", maxWidth: "300px", margin: "0 auto" }}>
                "<TaggedText text={viewingStory.story.caption} users={communityUsers} onOpenProfile={setViewingProfile ? (fan: any) => { setViewingStory(null); setViewingProfile(fan); } : undefined} />"
              </p>
            </div>

            <div style={{ paddingBottom: "16px", textAlign: "center" }}>
              {viewingStory.lastSent && (
                <div style={{ fontSize: "0.82rem", color: "#fbcfe8", fontWeight: 800, marginBottom: "8px" }}>
                  Hai reagito con {viewingStory.lastSent}!
                </div>
              )}
              <div style={{ display: "flex", justifyContent: "center", gap: "10px", background: "rgba(255,255,255,0.14)", padding: "10px 14px", borderRadius: "99px" }}>
                {["❤️", "😭", "😍", "🔥", "😱", "👏"].map((em) => (
                  <button
                    key={em}
                    onClick={() => reactToStory(viewingStory.uid, em)}
                    style={{ background: "none", border: "none", fontSize: "1.55rem", cursor: "pointer", transition: "transform 0.15s" }}
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
            {showSettings && (
        <div className="sk-overlay">
          <div className="sk-modal" role="dialog" aria-labelledby="sk-settings-title">
            <button className="sk-back-btn" onClick={() => setShowSettings(false)} title="Chiudi">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
            </button>
            <header className="sk-secondary-modal-heading"><h2 id="sk-settings-title">Impostazioni</h2></header>
            <section className="sk-card sk-theme-settings" aria-label="Aspetto">
              <h3>Aspetto</h3>
              <div role="group" aria-label="Tema Sakura">
                <button type="button" className="sk-add-pill" aria-pressed={theme === "system"} onClick={() => setTheme("system")}>Automatico</button>
                <button type="button" className="sk-add-pill" aria-pressed={theme === "day"} onClick={() => setTheme("day")}>Sakura Day</button>
                <button type="button" className="sk-add-pill" aria-pressed={theme === "night"} onClick={() => setTheme("night")}>Sakura Night</button>
              </div>
            </section>

            <section className="sk-card sk-theme-settings" aria-label="Fonti">
              <h3>Fonti</h3>
              <p className="sk-muted">Questa app usa l’API di TMDb e non è approvata o certificata da TMDb.</p>
              <a className="sk-sec-link" href="https://www.themoviedb.org/" target="_blank" rel="noreferrer">The Movie Database</a>
            </section>
            <section className="sk-card sk-theme-settings" aria-label="Lingua dei titoli">
              <h3>Lingua dei titoli</h3>
              <p className="sk-muted">Per catalogo e schede dei drama.</p>
              <div role="group" aria-label="Preferenza per i titoli">
                {([["international", "Internazionale"], ["italian", "Italiano se disponibile"], ["original", "Originale"]] as const)
                  .map(([value, label]) => <button key={value} type="button" className="sk-add-pill"
                    aria-pressed={titleLanguage === value} onClick={() => {
                      setTitleLanguage(value);
                      try { localStorage.setItem("sakura_title_language", value); } catch {}
                    }}>{label}</button>)}
              </div>
                <label className="sk-set-row">
                  <input type="checkbox" checked={automaticReviewTranslation} onChange={(event) => {
                    const enabled = event.target.checked;
                    setAutomaticReviewTranslation(enabled);
                    localStorage.setItem("sakura:auto-review-translation", enabled ? "on" : "off");
                  }} />
                  Traduci automaticamente le recensioni in italiano all’apertura
                </label>
            </section>
            <section className="sk-card sk-theme-settings" aria-label="Accessibilità">
              <h3>Accessibilità</h3>
              <div role="group" aria-label="Preferenze di lettura">
                {([["large", "Testo più grande"], ["contrast", "Contrasto elevato"], ["reduced", "Riduci animazioni"]] as const)
                  .map(([key, label]) => <button key={key} type="button" className="sk-add-pill" aria-pressed={reading[key]}
                    onClick={() => setReading((current: any) => ({ ...current, [key]: !current[key] }))}>{label}</button>)}
              </div>
            </section>

            <section className="sk-card sk-theme-settings" aria-labelledby="sk-platform-settings">
              <h3 id="sk-platform-settings">Piattaforme preferite</h3>
              <p className="sk-muted">Usale come filtro in Esplora Drama. La scelta è salvata su questo dispositivo.</p>
              <div role="group" aria-label="Scegli le piattaforme preferite">
                {platforms.map(({ value, label }) => <button key={value} type="button" className="sk-add-pill"
                  aria-pressed={preferredPlatforms.includes(value)} onClick={() => togglePreferredPlatform(value)}>{label}</button>)}
              </div>
            </section>
            <section className="sk-card sk-theme-settings" aria-labelledby="sk-spoiler-settings">
              <h3 id="sk-spoiler-settings">Protezione spoiler</h3>
              <p className="sk-muted">I commenti contrassegnati come spoiler restano coperti finché scegli di mostrarli.</p>
              <div role="group" aria-label="Commenti agli episodi">
                {([[false, "Segui il mio progresso"], [true, "Copri tutti i commenti agli episodi"]] as const)
                  .map(([strict, label]) => <button key={label} type="button" className="sk-add-pill"
                    aria-pressed={strictSpoilers === strict} onClick={() => {
                      setSpoilerPreference({ key: spoilerPreferenceKey, strict });
                      setRevealedIds([]);
                      try { localStorage.setItem(spoilerPreferenceKey, strict ? "strict" : "progress"); } catch {}
                    }}>{label}</button>)}
              </div>
            </section>
            <section className="sk-card sk-theme-settings" aria-label="Promemoria in app">
              <h3>Promemoria in app</h3>
              <div role="group" aria-label="Scegli quali avvisi mostrare">
                {([["episodes", "Nuovi episodi"], ["seasons", "Nuove stagioni"], ["actorReleases", "Uscite degli attori seguiti"], ["actorBirthdays", "Compleanni degli attori seguiti"], ["community", "Risposte Community"]] as const)
                  .map(([kind, label]) => <button key={kind} type="button" className="sk-add-pill" aria-pressed={personal.reminders[kind]}
                    onClick={() => personal.toggleReminders(kind)}>{label}</button>)}
              </div>
            </section>

            <div className="sk-card">
              <strong style={{ display: "block", fontSize: "0.95rem", marginBottom: "8px" }}>Profilo e Account Cloud</strong>
              {user ? (
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: "0.84rem", fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis" }}>{user.email}</div>
                    {(() => {
                      const status = profileSyncState?.uid === user.uid ? profileSyncState.status : undefined;
                      const failed = status === "load-error" || status === "save-error";
                      const timestamp = lastProfileSync?.uid === user.uid ? lastProfileSync.time :
                        Number(localStorage.getItem(`sakura:profile-sync:${user.uid}`));
                      return <>
                        <div className="sk-muted" role="status">{!online ? "In attesa di connessione" :
                          status === "load-error" ? "Impossibile caricare il profilo" :
                          status === "save-error" ? "Salvataggio cloud non riuscito" :
                          status === "saving" ? "Salvataggio cloud in corso…" :
                          profileReady ? "Profilo sincronizzato" : "Caricamento del profilo…"}</div>
                        {Number.isFinite(timestamp) && timestamp > 0 && timestamp <= 8.64e15 && <small className="sk-muted">
                          Ultimo salvataggio da questo dispositivo · <time dateTime={new Date(timestamp).toISOString()}>
                            {new Date(timestamp).toLocaleString("it-IT")}
                          </time>
                        </small>}
                        {online && failed && <button type="button" className="sk-sec-link"
                          onClick={() => setProfileSyncRetry((count: any) => count + 1)}>Riprova sincronizzazione</button>}
                      </>;
                    })()}
                  </div>
                  <button className="sk-add-pill" onClick={logoutUser}>Esci</button>
                </div>
              ) : (
                <>
                  <div style={{ display: "flex", gap: "6px", marginBottom: "10px" }}>
                    <button className={`sk-pill ${authMode === "signup" ? "active" : ""}`} style={{ flex: 1 }} onClick={() => setAuthMode("signup")}>Registrati</button>
                    <button className={`sk-pill ${authMode === "login" ? "active" : ""}`} style={{ flex: 1 }} onClick={() => setAuthMode("login")}>Accedi</button>
                  </div>
                  {authMode === "signup" && <input className="sk-area" placeholder="Nickname..." value={authNick} onChange={(e) => setAuthNick(e.target.value)} />}
                  <input className="sk-area" type="email" placeholder="Email..." value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} />
                                    <div style={{ position: "relative", marginBottom: "8px" }}>
                    <input
                      className="sk-area"
                      style={{ marginBottom: 0, paddingRight: "44px" }}
                      type={showPass ? "text" : "password"}
                      placeholder="Password (min. 6 caratteri)..."
                      value={authPass}
                      onChange={(e) => setAuthPass(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((v: any) => !v)}
                      style={{
                        position: "absolute",
                        right: "10px",
                        top: "50%",
                        transform: "translateY(-50%)",
                        background: "none",
                        border: "none",
                        fontSize: "1.1rem",
                        cursor: "pointer",
                        padding: "4px"
                      }}
                      title={showPass ? "Nascondi password" : "Mostra password"}
                    >
                      {showPass ? "🙈" : "👁️"}
                    </button>
                  </div>
                  
                  {authMsg && <p className="sk-muted" style={{ color: "#e63973" }}>{authMsg}</p>}
                  <button className="sk-btn-main" onClick={handleAuth}>{authMode === "signup" ? "Crea Account" : "Accedi ora"}</button>
                  <button onClick={handleResetPassword} style={{ width: "100%", background: "none", border: "none", color: "#e63973", fontSize: "0.78rem", fontWeight: 700, marginTop: "10px", cursor: "pointer" }}>
                    Password dimenticata? Recupera via email
                  </button>
                </>
              )}
            </div>

            <div className="sk-set-row" onClick={() => { setShowSettings(false); setShowImport(true); }}>
              <div className="sk-set-ico">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
              </div>
              <div>
                <strong style={{ display: "block", fontSize: "0.92rem" }}>Importa titoli</strong>
                <span style={{ fontSize: "0.75rem", color: "#7a5c68" }}>Aggiungi più drama asiatici contemporaneamente</span>
              </div>
            </div>

            <div className="sk-card">
              <strong style={{ display: "block", fontSize: "0.92rem", marginBottom: "6px" }}>Dati e Backup</strong>
              {profileReady && <CollectionBackup
                current={{ myDramas, tracker, folders, secretFolders, listStyle, watchedFilms }}
                onRestore={restoreCollection} confirm={confirmAction} />}
              <button
                className="sk-pill"
                style={{ width: "100%", padding: "10px", marginBottom: "8px", color: "#e63973", borderColor: "#e63973" }}
                onClick={async () => {
                  const candidates = myDramas.filter((drama: any) => {
                    const progress = getP(drama.id);
                    return (!drama.image || /^https?:|^\d+\./i.test(drama.title)) &&
                      !progress.watched && !progress.watchedSpecials?.length && !progress.favorite && !progress.paused && !progress.abandoned && !progress.rating &&
                      !progress.note && !progress.privateReview && !progress.folders?.length;
                  });
                  if (!candidates.length) { alert("Nessun titolo da pulire."); return; }
                  if (!await confirmAction(`Rimuovere ${candidates.length} ${candidates.length === 1 ? "titolo" : "titoli"} senza copertina o con un nome non valido? I titoli con progressi, note, voti, preferiti o liste personali sono esclusi.`)) return;
                  const ids = new Set(candidates.map(({ id }: any) => id));
                  setMyDramas((current: any) => current.filter(({ id }: any) => !ids.has(id)));
                }}
              >
                Controlla titoli importati da pulire
              </button>
                              
                  
                               <button
                  className="sk-pill"
                  style={{ width: "100%", justifyContent: "center", marginTop: "8px", marginBottom: "8px", color: "#9f1239", borderColor: "#9f1239" }}
                  onClick={async () => {
                    const candidates = toStart.filter(({ id }: any) => {
                      const progress = getP(id);
                      return !progress.favorite && !progress.folders?.length && !progress.rating && !progress.note && !progress.privateReview;
                    });
                    if (!candidates.length) { alert("Nessun titolo da rimuovere da Da iniziare."); return; }
                    if (!await confirmAction(`Rimuovere ${candidates.length} ${candidates.length === 1 ? "titolo" : "titoli"} da Da iniziare? Restano in raccolta e conservano i propri dati.`)) return;
                    setTracker((current: any) => {
                      const next = { ...current };
                      for (const { id } of candidates) {
                        const progress = current[id];
                        if (progress?.watchlist && !progress.watched && !progress.paused && !progress.favorite &&
                          !progress.folders?.length && !progress.rating && !progress.note && !progress.privateReview) {
                          next[id] = { ...progress, watchlist: false };
                        }
                      }
                      return next;
                    });
                  }}
                >
                  Svuota Da iniziare
                </button>
              
              

            </div>

            <div className="sk-set-row" onClick={() => { setShowSettings(false); setShowPrivacy(true); }}>
              <div className="sk-set-ico">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
              </div>
              <div>
                <strong style={{ display: "block", fontSize: "0.92rem" }}>Informativa sulla privacy</strong>
                <span style={{ fontSize: "0.75rem", color: "#7a5c68" }}>Licenze, privacy, termini e info sull'app</span>
              </div>
            </div>

            {canInstallApp && <button type="button" className="sk-set-row sk-install-setting" onClick={() => void installApp()}>
              Installa app
            </button>}

            {user && (
              <button onClick={deleteAccount} style={{ width: "100%", background: "none", border: "none", color: "#dc2626", fontSize: "0.8rem", fontWeight: 800, padding: "10px", cursor: "pointer" }}>
                Elimina definitivamente account e dati
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
