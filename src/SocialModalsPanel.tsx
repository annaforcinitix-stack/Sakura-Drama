import { useState } from "react";
import type { Drama } from "./appTypes";

type SocialModalsPanelProps = Record<string, any>;

export function SocialModalsPanel(props: SocialModalsPanelProps) {
  const [openFolder, setOpenFolder] = useState<string | null>(null);
  const [bigPhoto, setBigPhoto] = useState(false);
  const asArray = (value: any) => (Array.isArray(value) ? value : value && typeof value === "object" ? Object.values(value) : []);
  const profileName = typeof props.viewingProfile?.nick === "string" && props.viewingProfile.nick.trim() ? props.viewingProfile.nick : "Amica Sakura";
  const profileAvatar = typeof props.viewingProfile?.avatar === "string" ? props.viewingProfile.avatar : "";
  const profileDramas = asArray(props.viewingProfile?.myDramas).filter((d: any) => d && typeof d === "object");
  const profileFolders = asArray(props.viewingProfile?.publicFolders)
    .filter((f: any) => f && typeof f === "object")
    .map((f: any) => ({ ...f, name: typeof f.name === "string" && f.name.trim() ? f.name : "Lista Sakura", dramaIds: asArray(f.dramaIds) }));
  const { activePrivateConversation, bulkText, closePrivateChat, followingUids, handleBulkImport, loading, openDrama, openPrivateChat, privateChatLoading, privateChatTarget, privateMessageText, privateMessages, removePrivateChat, sendPrivateMessage, setBulkText, setPrivateMessageText, setShowImport, setShowPrivacy, setViewingProfile, showImport, showPrivacy, toggleFollowUser, user, viewingProfile } = props;
  return (
    <>
      {bigPhoto && profileAvatar && (
        <div className="sk-overlay" style={{ zIndex: 10040, background: "rgba(18,10,14,.94)", display: "grid", placeItems: "center" }} onClick={() => setBigPhoto(false)}>
          <img src={profileAvatar} alt={profileName} style={{ width: "min(88vw, 420px)", aspectRatio: "1", objectFit: "cover", borderRadius: "50%", border: "4px solid #e63973" }} />
        </div>
      )}
      {viewingProfile && (
        <div className="sk-overlay">
          <div className="sk-modal">
            <button className="sk-back-btn" onClick={() => setViewingProfile(null)} title="Torna indietro">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
            </button>
            <div style={{ paddingTop: "56px", textAlign: "center", marginBottom: "16px" }}>
              {profileAvatar.startsWith("data:") ? (
                <img src={profileAvatar} alt={profileName} onClick={() => setBigPhoto(true)} style={{ width: "80px", height: "80px", borderRadius: "50%", objectFit: "cover", border: "3px solid #e63973", margin: "0 auto 8px", cursor: "pointer" }} />
              ) : (
                <div style={{ width: "80px", height: "80px", borderRadius: "50%", background: "#fce8ef", border: "3px solid #e63973", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 8px", fontSize: "1.6rem", fontWeight: 900, color: "#e63973" }}>
                  {profileName.slice(0, 1).toUpperCase()}
                </div>
              )}
              <h2 style={{ fontSize: "1.3rem", fontWeight: 900 }}>{profileName}</h2>
              <p className="sk-muted">@{profileName.toLowerCase().replace(/\s+/g, "")}</p>
              <button
                className={`sk-pill ${followingUids.includes(viewingProfile.uid) ? "active" : ""}`}
                onClick={() => toggleFollowUser(viewingProfile.uid)}
              >
                {followingUids.includes(viewingProfile.uid) ? "✓ Seguito" : "+ Segui utente"}
              </button>
              <button
  className="sk-btn-main"
  style={{ marginTop: "12px", width: "100%" }}
  onClick={() => openPrivateChat(viewingProfile)}
  disabled={privateChatLoading}
>
  {privateChatLoading ? "Apro la chat..." : "✉️ Invia messaggio"}
</button>
            </div>

            {viewingProfile.isPrivate ? (
              <div className="sk-card" style={{ textAlign: "center", padding: "28px 16px" }}>
                <h3 style={{ marginBottom: "6px" }}>🔒 Questo profilo è privato</h3>
                <p className="sk-muted">L'utente ha scelto di mantenere private le proprie liste di visione.</p>
              </div>
            ) : (
              <>
                <div className="sk-sec-bar">
                  <div><h2>{openFolder ? `🌸 ${openFolder}` : `Le liste di ${profileName}`}</h2><p>Le cartelle segrete sono nascoste</p></div>
                  {openFolder && <button type="button" className="sk-add-pill" onClick={() => setOpenFolder(null)}>← Tutte le liste</button>}
                </div>
                {!openFolder && profileFolders.length > 0 && (
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "16px" }}>
                    {profileFolders.map((folder: any) => {
                      const posters = folder.dramaIds.map((id: number) => profileDramas.find((d: Drama) => d.id === id)).filter(Boolean).slice(0, 3);
                      return (
                        <button key={folder.name} type="button" onClick={() => setOpenFolder(folder.name)} style={{ textAlign: "left", border: "1px solid #efd0dc", borderRadius: "18px", background: "#fdf0f4", padding: "10px", cursor: "pointer" }}>
                          <span style={{ display: "flex", gap: "4px", height: "110px" }}>
                            {posters.map((d: Drama) => d.image && <img key={d.id} src={d.image} alt="" style={{ flex: 1, minWidth: 0, objectFit: "cover", borderRadius: "10px" }} />)}
                          </span>
                          <strong style={{ display: "block", marginTop: "8px", color: "#54213f" }}>🌸 {folder.name}</strong>
                          <span style={{ color: "#8c5a72", fontSize: "0.82rem" }}>{folder.dramaIds.length} {folder.dramaIds.length === 1 ? "titolo" : "titoli"}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              {(openFolder || !profileFolders.length) && <div className="sk-grid3">
  {profileDramas
    .filter((d: Drama) => !openFolder || profileFolders.find((f: any) => f.name === openFolder)?.dramaIds.includes(d.id))
    .slice(0, 60)
    .map((d: Drama) => (
      <div
        key={d.id}
        onClick={() => openDrama(d)}
      >
        <div className="sk-grid-item">
          {d.image && <img src={d.image} alt={d.title} />}
        </div>
        <div className="sk-grid-title">{d.title}</div>
      </div>
    ))}
</div>}
                     </>
          
            )}
          </div>
        </div>
      )}
      {activePrivateConversation && privateChatTarget && (
  <div className="sk-overlay" style={{ zIndex: 10030 }}>
    <div className="sk-modal sk-private-chat" role="dialog" aria-labelledby="sk-private-chat-title">
      <button
        className="sk-back-btn"
        onClick={closePrivateChat}
        title="Chiudi chat"
      >
        ✕
      </button>

      <div>
        <header className="sk-secondary-modal-heading"><h2 id="sk-private-chat-title">Chat con {privateChatTarget.nick}</h2></header>
        <div className="sk-chat-tools">
          <p className="sk-muted">Conversazione privata</p>
          <button type="button" className="sk-catalog-link" onClick={() => void removePrivateChat(activePrivateConversation)}>Elimina chat</button>
        </div>

        <div className="sk-chat-messages">
          {privateMessages.length === 0 ? (
            <p className="sk-muted" style={{ textAlign: "center" }}>
              Nessun messaggio. Scrivi per iniziare la conversazione!
            </p>
          ) : (
            privateMessages.map((message: any) => (
              <div
                key={message.id}
                style={{
                  display: "flex",
                  justifyContent:
                    message.uid === user?.uid ? "flex-end" : "flex-start",
                  marginBottom: "10px"
                }}
              >
                <div
                  className={`sk-chat-bubble${message.uid === user?.uid ? " sk-chat-bubble-own" : ""}`}
                >
                  <strong style={{ fontSize: "0.78rem" }}>
                    {message.user}
                  </strong>
                  <p style={{ margin: "4px 0" }}>{message.text}</p>
                  <span className="sk-muted" style={{ fontSize: "0.68rem" }}>
                    {new Date(message.time).toLocaleString("it-IT")}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        <textarea
          className="sk-area"
          placeholder="Scrivi un messaggio..."
          value={privateMessageText}
          onChange={(e) => setPrivateMessageText(e.target.value)}
          rows={3}
        />

        <button
          className="sk-btn-main"
          style={{ width: "100%", marginTop: "10px" }}
          onClick={sendPrivateMessage}
          disabled={privateChatLoading || !privateMessageText.trim()}
        >
          {privateChatLoading ? "Invio..." : "Invia messaggio"}
        </button>
      </div>
    </div>
  </div>
)}
            {showImport && (
        <div className="sk-overlay">
          <div className="sk-modal">
            <button className="sk-back-btn" onClick={() => setShowImport(false)} title="Chiudi">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
            </button>
            <div style={{ paddingTop: "56px" }}>
              <h2 style={{ marginBottom: "6px" }}>Importa Lista con Locandine</h2>
              <p className="sk-muted">Incolla titoli (uno per riga) o il testo condiviso da Sofa Time: scarico locandina, trama ed episodi.</p>
              <textarea className="sk-area" placeholder={"Goblin\nVincenzo\nCrash Landing on You"} value={bulkText} onChange={(e) => setBulkText(e.target.value)} />
              <button className="sk-btn-main" onClick={handleBulkImport}>{loading ? "Scarico catalogo..." : "Importa tutti"}</button>
            </div>
          </div>
        </div>
      )}

      {showPrivacy && (
        <div className="sk-overlay">
          <div className="sk-modal">
            <button className="sk-back-btn" onClick={() => setShowPrivacy(false)} title="Chiudi">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
            </button>
            <div style={{ paddingTop: "56px" }}>
              <h2 style={{ fontSize: "1.2rem", marginBottom: "12px" }}>Informativa sulla Privacy</h2>
              <p className="sk-muted" style={{ lineHeight: 1.55 }}>
                <strong>1. Dati raccolti:</strong> Sakura Universe usa Firebase per l’account e per sincronizzare il profilo e i dati della raccolta, come liste, progressi, voti e note private.<br /><br />
                <strong>2. Contenuti e Chat:</strong> Post, mini-recensioni pubbliche e commenti sono visibili agli altri utenti della Community. La mini-recensione privata è salvata nel profilo privato. I messaggi delle chat sono salvati per i partecipanti.<br /><br />
                <strong>3. Cancellazione dati:</strong> L'utente può eliminare in qualsiasi momento il proprio account e tutti i dati associati tramite il pulsante "Elimina definitivamente account e dati" nelle Impostazioni.<br /><br />
                <strong>4. Fonte Catalogo:</strong> I dati e le locandine dei titoli del catalogo sono forniti tramite API ufficiale TMDb (The Movie Database).
              </p>
              <button className="sk-btn-main" onClick={() => setShowPrivacy(false)}>Ho capito</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
