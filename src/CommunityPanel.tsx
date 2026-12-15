import { useState } from "react";
import { CommunityPoll } from "./CommunityPoll";
import { TagSuggestions, TaggedText } from "./Tagging";
import { SakuraFlower, SakuraIcon } from "./SakuraHome";
import { communityClubs } from "./appTypes";
import type { StoryItem } from "./appTypes";

type CommunityPanelProps = Record<string, any>;

export function CommunityPanel(props: CommunityPanelProps) {
  const { addCommunityComment, avatar, clubDraft, clubFilter, communityCommentDrafts, communityFeedStatus, communityHeader, communityNotice, communityPostImage, communityPostLoading, communityPostSpoiler, communityPostSpoilerEpisode, communityPostText, communityPosts, communityUsers, communityView, composerOpen, confirmAction, dbFetch, deleteCommunityPost, fanQuery, followBoxTab, followingUids, getP, handleCommunityPostImage, handleStoryPhotoUpload, hasOwnStory, loadCommunity, loadCommunityPosts, loadPrivateInbox, myDramas, myFollowers, myStory, openCommunityComments, openCommunityReport, openPrivateChat, openStoryCreator, pollDraft, postDramaId, postInput, postMenu, preferenceUid, preferences, privateInboxLoading, publishCommunityPost, removePrivateChat, revealedCommunityPostIds, reviewDraft, savedFeed, setClubDraft, setClubFilter, setCommunityCommentDrafts, setCommunityNotice, setCommunityPostImage, setCommunityPostSpoiler, setCommunityPostSpoilerEpisode, setCommunityPostText, setCommunityPosts, setCommunityPreferences, setCommunityReplyTarget, setComposerOpen, setFanQuery, setFollowBoxTab, setMyStory, setOpenCommunityComments, setPollDraft, setPostDramaId, setPostMenu, setRevealedCommunityPostIds, setReviewDraft, setSavedFeed, setShowStoryCreator, setStoryCaption, setStoryCustomImg, setStoryDramaId, setViewingProfile, setViewingStory, shareApp, shareCommunityPost, shareablePostDramas, showCommunityView, showStoryCreator, storyCaption, storyCustomImg, storyDramaId, toggleCommunityLike, toggleCommentLike, toggleCommunityPreference, toggleFollowUser, visibleFans, visibleInbox, visiblePosts, user } = props;
  const [postPanel, setPostPanel] = useState("");
  const tileStyle: any = { border: "1px solid #f0cbd8", background: "#fff7fa", borderRadius: 14, padding: "8px 4px", display: "grid", justifyItems: "center", gap: 3, font: "inherit", fontSize: ".72rem", fontWeight: 800, color: "#923653", cursor: "pointer" };
  return (
    <>
        <section className="sk-community" aria-labelledby="community-title">
          <div aria-hidden="true" style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none", zIndex: 0 }}>
            {[4,13,24,38,52,66,79,90].map((x, i) => (
              <span key={x} className="sk-community-petal" style={{ left: `${x}%`, width: 12 + (i % 3) * 4, height: 9 + (i % 3) * 3, animationDelay: `${-i * 1.7}s`, animationDuration: `${9 + i}s` }} />
            ))}
          </div>
          
          <header className="sk-community-header">
            <SakuraIcon name="community" />
            <div>
              <h1 id="community-title" ref={communityHeader} tabIndex={-1}>Community</h1>
              <p>Condividi la tua passione per i drama</p>
            </div>
          </header>
          <details className="sk-community-rules">
            <summary>Regole della Community</summary>
            <p>Rispetta gli altri fan, evita molestie e dati personali, segnala gli spoiler e indica l’episodio quando lo conosci. Usa «Segnala» per inviare un contenuto da verificare.</p>
          </details>
          <div className="sk-community-views" role="group" aria-label="Sezioni della Community">
            {([
              ["feed", "Bacheca", "news"],
              ["stories", "Storie", "play"],
              ["messages", "Messaggi", "mail"],
            ] as const).map(([view, label, icon]) => {
              const unread = view === "messages" && visibleInbox.some((item: any) => (item.unreadCount ?? 0) > 0);
              return (
                <button type="button" key={view} aria-pressed={communityView === view} onClick={() => showCommunityView(view)}
                  aria-label={view === "messages" ? (unread ? "Messaggi privati, ci sono messaggi non letti" : "Messaggi privati") : undefined}>
                  <SakuraIcon name={icon} />
                  <span>{label}</span>
                  {unread && <span className="sk-community-unread" aria-hidden="true" />}
                </button>
              );
            })}
          </div>

          {communityView === "feed" && communityUsers.length > 0 && (
            <section aria-label="Le nostre amiche" style={{ order: 4 }}>
              <h2 style={{ margin: "4px 2px 8px", fontSize: "1.05rem", textAlign: "center" }}>💗 Le nostre amiche</h2>
              <div style={{ display: "flex", gap: 18, justifyContent: "center", padding: "2px 2px 8px" }}>
                {(() => {
                  const byUid = new Map<any, any>(communityUsers.map((fan: any) => [fan.uid, fan]));
                  communityPosts.forEach((post: any) => {
                    if (post.authorUid && !byUid.has(post.authorUid)) byUid.set(post.authorUid, { uid: post.authorUid, nick: post.authorNick || post.nick || "Nuova amica", avatar: post.authorAvatar || "" });
                  });
                  const fans = [...byUid.values()].filter((fan: any) => fan.uid !== user.uid);
                  const meli = fans.find((fan: any) => fan.nick.toLowerCase().startsWith("meli"));
                  const yuri = fans.find((fan: any) => fan.nick.toLowerCase().startsWith("yuri"));
                  const recentUid = [...communityPosts].sort((a: any, b: any) => b.createdAt - a.createdAt).find((post: any) => post.authorUid && post.authorUid !== user.uid && post.authorUid !== meli?.uid && post.authorUid !== yuri?.uid)?.authorUid;
                  const newest = fans.find((fan: any) => fan.uid === recentUid) || fans.filter((fan: any) => fan !== meli && fan !== yuri).sort((a: any, b: any) => a.nick.localeCompare(b.nick))[0];
                  return [meli, yuri, newest].filter(Boolean);
                })().map((fan: any) => (
                  <button key={fan.uid} type="button" onClick={() => setViewingProfile(fan)}
                    style={{ background: "none", border: 0, display: "grid", justifyItems: "center", gap: 5, minWidth: 64, cursor: "pointer", color: "inherit", font: "inherit" }}>
                    <span style={{ width: 60, height: 60, borderRadius: "50%", overflow: "hidden", display: "grid", placeItems: "center", background: "#fce8ef", border: "3px solid #f3a8c3", fontWeight: 900, color: "#923653", fontSize: "1.2rem" }}>
                      {fan.avatar ? <img src={fan.avatar} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : fan.nick.slice(0, 1).toUpperCase()}
                    </span>
                    <span style={{ fontWeight: 800, fontSize: ".82rem", maxWidth: 72, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{fan.nick}</span>
                  </button>
                ))}
                <button type="button" onClick={() => showCommunityView("fans")}
                  style={{ background: "none", border: 0, display: "grid", justifyItems: "center", gap: 5, minWidth: 64, cursor: "pointer", color: "inherit", font: "inherit" }}>
                  <span style={{ width: 60, height: 60, borderRadius: "50%", display: "grid", placeItems: "center", background: "#923653", color: "#fff", fontWeight: 900, fontSize: ".8rem" }}>Tutte</span>
                  <span style={{ fontWeight: 800, fontSize: ".82rem" }}>Fan 💗</span>
                </button>
              </div>
            </section>
          )}

          {communityView === "stories" && (
            <section className="sk-stories-block" aria-labelledby="community-stories">
              <h2 id="community-stories">Storie</h2>
              <div className="sk-community-story-strip">
                <div className="sk-community-own-story">
                  <button
                    type="button"
                    className="sk-community-story"
                    aria-label="La tua storia"
                    onClick={() => {
                      if (hasOwnStory && myStory) {
                        setViewingStory({ uid: user.uid, nick: user.nick, avatar, story: myStory });
                      } else {
                        openStoryCreator();
                      }
                    }}
                  >
                    <span className="sk-community-story-ring">
                      {hasOwnStory
                        ? (avatar ? <img src={avatar} alt="" /> : user.nick.slice(0, 1).toUpperCase())
                        : "+"}
                    </span>
                    <span>La tua</span>
                  </button>
                  {hasOwnStory && (
                    <button
                      type="button"
                      className="sk-community-story-edit"
                      aria-label="Aggiorna la tua storia"
                      onClick={openStoryCreator}
                    >
                      +
                    </button>
                  )}
                </div>
                {communityUsers.filter((fan: any) => fan.myStory && Date.now() - fan.myStory.createdAt < 86400000 && !preferences.hidden.includes(fan.uid)).map((fan: any) => (
                  <button
                    type="button"
                    className="sk-community-story"
                    data-seen={preferences.seen.includes(`${fan.uid}:${fan.myStory.createdAt}`)}
                    key={fan.uid}
                    aria-label={`Storia di ${fan.nick}`}
                    onClick={() => {
                      const storyKey = `${fan.uid}:${fan.myStory.createdAt}`;
                      if (!preferences.seen.includes(storyKey)) toggleCommunityPreference("seen", storyKey);
                      setViewingStory({ uid: fan.uid, nick: fan.nick, avatar: fan.avatar, story: fan.myStory });
                    }}
                  >
                    <span className="sk-community-story-ring">
                      {fan.avatar ? <img src={fan.avatar} alt="" /> : fan.nick.slice(0, 1).toUpperCase()}
                    </span>
                    <span className="sk-community-story-name">{fan.nick}</span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {communityNotice && <p className="sk-community-notice" role="status">{communityNotice}</p>}
          {communityView === "feed" && (
            <>
              {!composerOpen && <div style={{ order: 4, display: "flex", alignItems: "center", gap: 10, background: "#fffafd", border: "1px solid #f0cbd8", borderRadius: 99, padding: "6px 8px 6px 6px" }}>
                <span style={{ width: 40, height: 40, borderRadius: "50%", overflow: "hidden", flex: "none", display: "grid", placeItems: "center", background: "#fce8ef" }}>{avatar ? <img src={avatar} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <SakuraFlower />}</span>
                <button type="button" onClick={() => { setComposerOpen(true); setTimeout(() => postInput.current?.focus(), 50); }} style={{ flex: 1, textAlign: "left", background: "none", border: 0, font: "inherit", fontSize: "1rem", color: "#7a5c68", cursor: "pointer", padding: "8px 2px" }}>{reviewDraft ? "Riprendi la mini-recensione…" : "A cosa stai pensando?"}</button>
                <label aria-label="Galleria" style={{ width: 40, height: 40, borderRadius: "50%", display: "grid", placeItems: "center", fontSize: "1.25rem", cursor: "pointer", flex: "none" }}>🖼️<input type="file" accept="image/*" style={{ display: "none" }} onChange={(event) => { setComposerOpen(true); handleCommunityPostImage(event); }} /></label>
              </div>}
              <aside className="sk-weekly-question" aria-label="Domanda della settimana" style={{ order: 3 }}>
                <details>
                  <summary style={{ display: "flex", alignItems: "center", gap: 12, cursor: "pointer", listStyle: "none" }}>
                    <span style={{ flex: 1 }}>
                      <strong>Domanda della settimana</strong>
                      <p>{[
                        "Quale drama consiglieresti a chi non ne ha mai visto uno?",
                        "Quale personaggio secondario meritava una storia tutta sua?",
                        "Quale colonna sonora ti ha ricordato un drama dopo il finale?",
                        "Quale drama vorresti poter rivedere per la prima volta?",
                      ][Math.floor(Date.now() / 604800000) % 4]}</p>
                    </span>
                    <span aria-hidden="true" style={{ width: 46, height: 46, borderRadius: "50%", background: "#fce8ef", color: "#923653", display: "grid", placeItems: "center", fontSize: 28, fontWeight: 900, flex: "none" }}>›</span>
                  </summary>
                  <div style={{ display: "grid", gap: 8, marginTop: 12 }}>
                    <button type="button" className="sk-btn-main" onClick={() => {
                      const question = [
                        "Quale drama consiglieresti a chi non ne ha mai visto uno?",
                        "Quale personaggio secondario meritava una storia tutta sua?",
                        "Quale colonna sonora ti ha ricordato un drama dopo il finale?",
                        "Quale drama vorresti poter rivedere per la prima volta?",
                      ][Math.floor(Date.now() / 604800000) % 4];
                      setCommunityPostText(`🌸 Domanda della settimana: ${question}\n\n`);
                      setComposerOpen(true);
                    }}>✍️ Rispondi con un post</button>
                    <button type="button" className="sk-add-pill" style={{ padding: 12, fontSize: "1rem" }} onClick={() => {
                      setCommunityPostText("");
                      setComposerOpen(true);
                    }}>🌸 Scrivi un post tuo</button>
                  </div>
                </details>
              </aside>
              <details className="sk-club-chips" style={{ display: "block" }}>
                <summary style={{ display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer", listStyle: "none", background: "#fff", borderRadius: 99, padding: "12px 16px", fontWeight: 900 }}>
                  <span>🌸 I petali di Sakura{clubFilter ? ` · ${communityClubs.find(([id]) => id === clubFilter)?.[1] || ""}` : ""}</span><span aria-hidden="true" style={{ width: 42, height: 42, borderRadius: "50%", background: "#fce8ef", color: "#923653", display: "grid", placeItems: "center", fontSize: 28, fontWeight: 900, flex: "none" }}>›</span>
                </summary>
                <div role="group" aria-label="Sezioni dei petali" style={{ display: "flex", gap: 7, flexWrap: "wrap", marginTop: 10 }}>
                  <button type="button" aria-pressed={!clubFilter} onClick={() => setClubFilter("")}>Tutti i petali</button>
                  {communityClubs.map(([id, label]) => <button key={id} type="button"
                    aria-pressed={clubFilter === id} onClick={() => setClubFilter(id)}>{label}</button>)}
                </div>
              </details>
              <form hidden={!composerOpen} style={{ order: 5, background: "#fffafd", border: "1px solid #f0cbd8", borderRadius: 22, padding: 14 }} onSubmit={(event) => { event.preventDefault(); void publishCommunityPost(); }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
                  <button type="button" aria-label="Chiudi" onClick={() => setComposerOpen(false)} style={{ background: "none", border: 0, fontSize: "1.2rem", cursor: "pointer", color: "#923653", padding: 4 }}>✕</button>
                  <strong style={{ flex: 1, textAlign: "center", fontSize: "1.05rem" }}>{reviewDraft ? "Mini-recensione" : "Nuovo post"}</strong>
                  <button type="submit" className="sk-btn-main" style={{ padding: "8px 16px", borderRadius: 99 }} disabled={communityPostLoading || (!communityPostText.trim() && (Boolean(reviewDraft) || pollDraft !== undefined || !communityPostImage))}>{communityPostLoading ? "…" : "Pubblica"}</button>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                  <span style={{ width: 42, height: 42, borderRadius: "50%", overflow: "hidden", flex: "none", display: "grid", placeItems: "center", background: "#fce8ef" }}>{avatar ? <img src={avatar} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <SakuraFlower />}</span>
                  <div><strong>{user.nick}</strong>{reviewDraft && <div className="sk-muted">{reviewDraft.title}</div>}</div>
                </div>
                <textarea ref={postInput} id="community-post-text" aria-label="Testo del post" value={communityPostText} onChange={(event) => setCommunityPostText(event.target.value)} placeholder={pollDraft !== undefined ? "Domanda del sondaggio…" : "A cosa stai pensando?"} rows={4} maxLength={1000} style={{ width: "100%", boxSizing: "border-box", border: "1px solid #efd0dc", borderRadius: 16, padding: 12, font: "inherit", fontSize: "1rem", background: "#fff", color: "#34212a", resize: "vertical" }} />
                <TagSuggestions value={communityPostText} users={communityUsers} myUid={user.uid} myNick={user.nick} onPick={setCommunityPostText} />
                {communityPostImage && (<div style={{ marginTop: 10 }}><img src={communityPostImage} alt="Anteprima del post" style={{ width: "100%", maxHeight: 260, objectFit: "contain", borderRadius: 14, background: "#fce8ef" }} /><button type="button" onClick={() => setCommunityPostImage("")} style={{ border: 0, background: "transparent", color: "#c02655", padding: "8px 0", cursor: "pointer", fontWeight: 700 }}>Rimuovi foto</button></div>)}
                <p style={{ margin: "14px 2px 8px", fontWeight: 900, fontSize: ".9rem" }}>Aggiungi al tuo post</p>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 7 }}>
                  <label style={tileStyle}><span style={{ fontSize: "1.1rem" }}>🖼️</span>Galleria<input type="file" accept="image/*" style={{ display: "none" }} onChange={handleCommunityPostImage} /></label>
                  <button type="button" style={tileStyle} onClick={() => { setCommunityPostText((old: string) => (old && !old.endsWith(" ") ? old + " " : old) + "@"); setTimeout(() => postInput.current?.focus(), 50); }}><span style={{ fontSize: "1.1rem" }}>💗</span>Tagga</button>
                  <button type="button" style={tileStyle} aria-pressed={pollDraft !== undefined} onClick={() => setPollDraft((current: any) => current === undefined ? "" : undefined)}><span style={{ fontSize: "1.1rem" }}>📊</span>Sondaggio</button>
                  <button type="button" style={tileStyle} aria-pressed={communityPostSpoiler} onClick={() => setCommunityPostSpoiler(!communityPostSpoiler)}><span style={{ fontSize: "1.1rem" }}>👀</span>Spoiler</button>
                  <button type="button" style={tileStyle} aria-pressed={postPanel === "drama"} onClick={() => setPostPanel(postPanel === "drama" ? "" : "drama")}><span style={{ fontSize: "1.1rem" }}>🎭</span>Drama</button>
                  <button type="button" style={tileStyle} aria-pressed={postPanel === "petali"} onClick={() => setPostPanel(postPanel === "petali" ? "" : "petali")}><span style={{ fontSize: "1.1rem" }}>🌸</span>I petali</button>
                </div>
                {pollDraft !== undefined && <label style={{ display: "grid", gap: 6, marginTop: 12, fontWeight: 700, fontSize: ".85rem" }}>Opzioni del sondaggio<textarea rows={4} maxLength={404} value={pollDraft} onChange={(event) => setPollDraft(event.target.value)} placeholder="Da 2 a 4 opzioni, una per riga" style={{ border: "1px solid #efd0dc", borderRadius: 12, padding: 10, font: "inherit" }} /></label>}
                {communityPostSpoiler && <input type="text" value={communityPostSpoilerEpisode} onChange={(e) => setCommunityPostSpoilerEpisode(e.target.value)} aria-label="Episodio dello spoiler" placeholder="Episodio (facoltativo, es. episodio 8)" style={{ width: "100%", boxSizing: "border-box", marginTop: 12, padding: 11, borderRadius: 12, border: "1px solid #efd0dc", background: "#fffafd", color: "#34212a", font: "inherit" }} />}
                {postPanel === "drama" && shareablePostDramas.length > 0 && <label style={{ display: "grid", gap: 6, marginTop: 12, fontWeight: 700, fontSize: ".85rem" }}>Associa un drama<select value={postDramaId} onChange={(event) => setPostDramaId(event.target.value)} style={{ padding: 10, borderRadius: 12, border: "1px solid #efd0dc", font: "inherit" }}><option value="">Nessun drama associato</option>{shareablePostDramas.map((drama: any) => <option key={drama.id} value={drama.id}>{drama.title}</option>)}</select></label>}
                {postPanel === "petali" && <label style={{ display: "grid", gap: 6, marginTop: 12, fontWeight: 700, fontSize: ".85rem" }}>Dove lo pubblichi?<select value={clubDraft} onChange={(event) => setClubDraft(event.target.value)} style={{ padding: 10, borderRadius: 12, border: "1px solid #efd0dc", font: "inherit" }}><option value="">Bacheca generale</option>{communityClubs.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>}
                {reviewDraft && <button type="button" className="sk-sec-link" style={{ marginTop: 10 }} onClick={async () => { if ((communityPostText.trim() || communityPostImage) && !await confirmAction("Eliminare la bozza della mini-recensione pubblica?")) return; setReviewDraft(undefined); setCommunityPostText(""); setCommunityPostImage(""); setCommunityPostSpoiler(false); setCommunityPostSpoilerEpisode(""); setComposerOpen(false); }}>Annulla recensione</button>}
              </form>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: "18px 2px 12px" }}>
                <h2 className="sk-community-feed-title">{savedFeed ? "Post salvati" : "Post recenti"}</h2>
                <button type="button" className="sk-sec-link" aria-pressed={savedFeed} onClick={() => setSavedFeed(!savedFeed)}>Salvati</button>
                <button type="button" className="sk-sec-link" onClick={() => void loadCommunityPosts()}>Aggiorna</button>
              </div>

              {communityFeedStatus === "error" && (
                <p className="sk-muted" role="alert">Impossibile caricare la bacheca. Tocca Aggiorna per riprovare.</p>
              )}
              {visiblePosts.length === 0 && communityFeedStatus !== "error" ? (
                <div className="sk-community-empty">
                  {communityFeedStatus === "loading" && <p className="sk-muted" role="status">Caricamento dei post…</p>}
                  {communityFeedStatus === "ready" && (savedFeed ? <p className="sk-muted">Qui ritroverai i post che salvi.</p> : <>
                    <SakuraIcon name="community" />
                    <p className="sk-muted">Quale drama stai guardando? Raccontalo alla Community.</p>
                    <button type="button" className="sk-catalog-button" onClick={() => { setComposerOpen(true); postInput.current?.focus(); }}>Scrivi il primo post</button>
                  </>)}
                </div>
              ) : (
                visiblePosts.map((post: any) => (
                  <article className="sk-card sk-community-post" id={`community-post-${post.id}`} key={post.id}>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "12px" }}>
                      {post.avatar ? (
                        <img src={post.avatar} alt={post.nick} style={{ width: "42px", height: "42px", borderRadius: "50%", objectFit: "cover" }} />
                      ) : (
                        <div style={{ width: "42px", height: "42px", borderRadius: "50%", background: "#fce8ef", display: "grid", placeItems: "center", color: "#e63973", fontWeight: 900 }}>
                          {(post.nick || "?").slice(0, 1).toUpperCase()}
                        </div>
                      )}
                      <div>
                        <strong>{post.nick}</strong>
                        <div className="sk-muted">{new Date(post.createdAt).toLocaleString("it-IT", { dateStyle: "short", timeStyle: "short" })}</div>
                      </div>
                      <div className="sk-community-post-menu">
                        <button type="button" className="sk-sec-link" aria-label="Opzioni del post"
                          aria-expanded={postMenu === post.id} onClick={() => setPostMenu(postMenu === post.id ? null : post.id)}>
                          <SakuraIcon name="more" />
                        </button>
                        {postMenu === post.id && <div className="sk-community-post-menu-items">
                          {post.authorUid === user.uid ?
                            <button type="button" onClick={() => { setPostMenu(null); void deleteCommunityPost(post); }}>Elimina post</button>
                            : <>
                              <button type="button" onClick={() => { setPostMenu(null); openCommunityReport({ uid: post.authorUid, id: post.id, text: post.text, kind: "post", postId: post.id }); }}>Segnala post</button>
                              <button type="button" onClick={() => { setPostMenu(null); toggleCommunityPreference("hidden", post.authorUid); }}>Nascondi utente</button>
                            </>}
                        </div>}
                      </div>
                    </div>
                    {post.spoiler && !revealedCommunityPostIds.includes(post.id) ? (
                <button
                  type="button"
                  onClick={() => setRevealedCommunityPostIds((old: any) => [...old, post.id])}
                  style={{
                    width: "100%",
                    padding: "28px 16px",
                    border: "1px solid #e8b8ca",
                    borderRadius: "16px",
                    background: "linear-gradient(135deg, #fce8ef, #f8d5e3)",
                    color: "#8c1d40",
                    cursor: "pointer",
                    textAlign: "center",
                    marginBottom: "12px"
                  }}
                >
                  <span style={{ display: "block", fontSize: "2rem" }}>🙈</span>
                  <strong>Questo post contiene spoiler</strong>
                  <span style={{ display: "block", marginTop: "6px", fontSize: "0.85rem" }}>
                    {post.spoilerEpisode ? post.spoilerEpisode + " · " : ""}
                    Tocca per mostrare
                  </span>
                </button>
              ) : (
                <>
                  {post.spoiler && (
                    <div style={{ color: "#9b7886", fontSize: "0.78rem", marginBottom: "8px" }}>
                      👀 Spoiler mostrato
                    </div>
                  )}
                  {communityClubs.find(([id]) => id === post.club)?.[1] && <p className="sk-muted">
                    {communityClubs.find(([id]) => id === post.club)?.[1]}
                  </p>}
                  {post.kind === "review" && <p className="sk-muted">Mini-recensione</p>}
                  {typeof post.drama?.title === "string" && Number.isSafeInteger(post.drama.id) && post.drama.id > 0 &&
                    <a className="sk-add-pill sk-community-linked-title" href={`https://www.themoviedb.org/tv/${post.drama.id}`}
                      target="_blank" rel="noreferrer">{post.drama.title}</a>}
                  {post.text && <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", margin: "0 0 12px", lineHeight: 1.35, fontFamily: "'Caveat', cursive", fontSize: "1.45rem", fontWeight: 600, color: "#54213f" }}><TaggedText text={post.text} users={communityUsers} onOpenProfile={setViewingProfile} /></p>}
                  {post.poll && <CommunityPoll question={post.text} options={post.poll.options} votes={post.pollVotes} uid={user.uid}
                    onVote={async (option) => {
                      const response = await dbFetch(`/communityPosts/${post.id}/pollVotes/${user.uid}.json`, {
                        method: "PUT",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify(option),
                      });
                      if (!response.ok) throw new Error("Voto non salvato");
                      setCommunityPosts((current: any) => current.map((item: any) => item.id === post.id ?
                        { ...item, pollVotes: { ...item.pollVotes, [user.uid]: option } } : item));
                    }} />}
                  {post.imageUrl && (
                    <img src={post.imageUrl} alt="Foto del post" style={{ width: "100%", maxHeight: "340px", objectFit: "cover", borderRadius: "14px", background: "#fce8ef", marginBottom: "10px" }} />
                  )}
                </>
              )}
                    <div className="sk-community-post-actions">
                      <button type="button" aria-pressed={!!post.likes?.[user.uid]} onClick={() => toggleCommunityLike(post)}>
                        {post.likes?.[user.uid] ? "♥" : "♡"} {Object.values(post.likes || {}).filter(Boolean).length} Mi piace
                      </button>
                      <button
                        type="button"
                        aria-expanded={openCommunityComments === post.id && (!post.spoiler || revealedCommunityPostIds.includes(post.id))}
                        aria-controls={`community-comments-${post.id}`}
                        disabled={post.spoiler && !revealedCommunityPostIds.includes(post.id)}
                        onClick={() => setOpenCommunityComments((current: any) => current === post.id ? null : post.id)}
                      >
                        Commenta ({Object.keys(post.comments || {}).length})
                      </button>
                      <button type="button" aria-pressed={preferences.saved.includes(post.id)}
                        onClick={() => toggleCommunityPreference("saved", post.id)}>{preferences.saved.includes(post.id) ? "Salvato" : "Salva"}</button>
                      <button type="button" onClick={() => void shareCommunityPost(post)}>Condividi</button>
                    </div>
                    <div id={`community-comments-${post.id}`} hidden={openCommunityComments !== post.id || (post.spoiler && !revealedCommunityPostIds.includes(post.id))}>
                      {(Object.values(post.comments || {}) as any[]).filter((comment: any) => !preferences.hidden.includes(comment.authorUid)).sort((a: any, b: any) => a.createdAt - b.createdAt).map((comment: any) => (
                        <div key={comment.id} style={{ display: "flex", gap: "8px", marginTop: "10px", alignItems: "flex-start" }}>
                          {comment.avatar ? (
                            <img src={comment.avatar} alt="" style={{ width: "30px", height: "30px", borderRadius: "50%", objectFit: "cover" }} />
                          ) : (
                            <div style={{ width: "30px", height: "30px", flexShrink: 0, borderRadius: "50%", background: "#fce8ef", display: "grid", placeItems: "center", color: "#e63973", fontWeight: 800 }}>
                              {(comment.nick || "?").slice(0, 1).toUpperCase()}
                            </div>
                          )}
                          <div style={{ background: "#fff7fa", borderRadius: "12px", padding: "8px 10px", flex: 1, minWidth: 0 }}>
                            <strong style={{ fontSize: "0.78rem" }}>{comment.nick}</strong>
                            <button type="button" className="sk-sec-link sk-community-reply" onClick={() => {
                              setCommunityReplyTarget((current: any) => ({ ...current, [post.id]: comment.id }));
                              setCommunityCommentDrafts((old: any) => ({ ...old, [post.id]: `@${comment.nick} ${old[post.id] || ""}`.slice(0, 500) }));
                              document.getElementById(`comment-draft-${post.id}`)?.focus();
                            }}>Rispondi</button>
                            {comment.authorUid !== user.uid && <button type="button" className="sk-sec-link sk-community-reply"
                              onClick={() => openCommunityReport({ uid: comment.authorUid, id: comment.id, text: comment.text, kind: "post-comment", postId: post.id })}>
                              Segnala commento
                            </button>}
                            <p style={{ margin: "3px 0 0", fontSize: "0.84rem", whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}><TaggedText text={comment.text} users={communityUsers} onOpenProfile={setViewingProfile} /></p>
                            <button type="button" aria-pressed={!!comment.likes?.[user.uid]} onClick={() => toggleCommentLike(post, comment)} style={{ background: "none", border: 0, color: "#923653", fontWeight: 800, cursor: "pointer", padding: "4px 0 0", font: "inherit", fontSize: ".8rem" }}>{comment.likes?.[user.uid] ? "♥" : "♡"} {Object.values(comment.likes || {}).filter(Boolean).length || ""} Mi piace</button>
                          </div>
                        </div>
                      ))}
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginTop: "12px" }}>
                        <input
                          id={`comment-draft-${post.id}`}
                          aria-label="Scrivi un commento"
                          value={communityCommentDrafts[post.id] || ""}
                          onChange={(e) => setCommunityCommentDrafts((old: any) => ({ ...old, [post.id]: e.target.value }))}
                          placeholder="Scrivi un commento..."
                          maxLength={500}
                          style={{ flex: 1, minWidth: 0, border: "1px solid #efd0dc", borderRadius: "12px", padding: "10px", background: "#fffafd", color: "#34212a" }}
                        />
                        <TagSuggestions value={communityCommentDrafts[post.id] || ""} users={communityUsers} myUid={user.uid} myNick={user.nick} onPick={(value: string) => setCommunityCommentDrafts((old: any) => ({ ...old, [post.id]: value }))} />
                        <button type="button" className="sk-pill active" onClick={() => addCommunityComment(post)} disabled={!(communityCommentDrafts[post.id] || "").trim()}>
                          Invia
                        </button>
                      </div>
                    </div>
                  </article>
                ))
              )}
            </>
          )}

          {communityView === "messages" && (
            <div className="sk-card" style={{ padding: "14px", borderRadius: "22px", marginBottom: "14px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                <h2>Messaggi privati</h2>
                <button
                  onClick={loadPrivateInbox}
                  className="sk-add-pill"
                  style={{ fontSize: "0.72rem", padding: "6px 10px" }}
                >
                  Aggiorna
                </button>
              </div>

              {!user ? (
                <p className="sk-muted">Accedi per vedere i tuoi messaggi privati.</p>
              ) : privateInboxLoading ? (
                <p className="sk-muted">Caricamento messaggi...</p>
              ) : visibleInbox.length === 0 ? (
                <p className="sk-muted" style={{ fontSize: "0.82rem" }}>
                  Non hai ancora conversazioni. Puoi iniziare una chat dal profilo di un'altra persona.
                </p>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  {visibleInbox.map((item: any) => (
                    <div className="sk-inbox-item" key={item.conversationId}>
                    <button
                      onClick={() => openPrivateChat({
                        uid: item.otherUid,
                        nick: item.otherNick,
                        avatar: item.otherAvatar
                      })}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "10px",
                        width: "100%",
                        padding: "10px",
                        border: "1px solid #efd0dc",
                        borderRadius: "14px",
                        background: "#fdf6f8",
                        color: "#1f171b",
                        textAlign: "left",
                        cursor: "pointer"
                      }}
                    >
                      {item.otherAvatar ? (
                        <img
                          src={item.otherAvatar}
                          alt=""
                          style={{ width: "38px", height: "38px", borderRadius: "50%", objectFit: "cover" }}
                        />
                      ) : (
                        <span style={{ fontSize: "1.5rem" }}>👤</span>
                      )}
                      <span className="sk-inbox-preview">
                        <strong>{item.otherNick}</strong>
                        {item.preview && <small>{item.preview}</small>}
                        {item.previewTime && <time dateTime={new Date(item.previewTime).toISOString()}>
                          {new Date(item.previewTime).toLocaleString("it-IT", { dateStyle: "short", timeStyle: "short" })}
                        </time>}
                      </span>
            {item.unreadCount ? (
              <span style={{
                background: "#e63973",
                color: "white",
                borderRadius: "50%",
                minWidth: "22px",
                height: "22px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "0.72rem",
                fontWeight: 800
              }}>
                {item.unreadCount}
              </span>
            ) : null}
                      <span style={{ marginLeft: "auto", color: "#e63973" }}>Apri ›</span>
                    </button>
                    <button type="button" className="sk-inbox-remove" aria-label={`Elimina chat con ${item.otherNick}`}
                      onClick={() => void removePrivateChat(item.conversationId)}>×</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {communityView === "fans" && (
            <>
              <h2>Scopri altri fan</h2>
              <input className="sk-community-fan-search" type="search" aria-label="Cerca fan"
                placeholder="Cerca per nome o username" value={fanQuery} onChange={(event) => setFanQuery(event.target.value)} />
              {fanQuery && <button type="button" className="sk-sec-link" onClick={() => setFanQuery("")}>Cancella ricerca fan</button>}
              {preferences.hidden.length > 0 && <details className="sk-community-rules">
                <summary>Utenti nascosti su questo dispositivo ({preferences.hidden.length})</summary>
                <p>I loro contenuti e le loro chat sono nascosti nella tua app. Possono ancora contattarti.</p>
                <ul className="sk-personal-events">
                  {preferences.hidden.map((uid: any, index: any) => {
                    const name = communityUsers.find((fan: any) => fan.uid === uid)?.nick ||
                      communityPosts.find((post: any) => post.authorUid === uid)?.nick || `Utente ${index + 1}`;
                    return <li key={uid}>
                      <span>{name}</span>
                      <button type="button" className="sk-sec-link" onClick={() => toggleCommunityPreference("hidden", uid)}>Mostra {name}</button>
                    </li>;
                  })}
                </ul>
              </details>}
              {preferences.hidden.length > 0 && <button type="button" className="sk-sec-link" onClick={() => {
                try {
                  localStorage.removeItem(`sakura:community:${preferenceUid}:hidden`);
                  setCommunityPreferences({ ...preferences, hidden: [] });
                } catch {
                  setCommunityNotice("Impossibile ripristinare gli utenti nascosti.");
                }
              }}>Mostra di nuovo gli utenti nascosti</button>}
              <div className="sk-community-fan-tools">
                <button type="button" className="sk-sec-link" onClick={shareApp}>Invita un fan</button>
                <button type="button" className="sk-sec-link" onClick={loadCommunity}>Aggiorna</button>
              </div>
              <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: "12px", marginBottom: "10px" }}>
                <button
                  type="button"
                  onClick={() => setFollowBoxTab((prev: any) => (prev === "followers" ? null : "followers"))}
                  style={{
                    background: followBoxTab === "followers" ? "#fce8ef" : "transparent",
                    border: followBoxTab === "followers" ? "1px solid #f0cbd8" : "1px solid transparent",
                    borderRadius: "99px",
                    padding: "4px 12px",
                    fontSize: "0.82rem",
                    fontWeight: 800,
                    cursor: "pointer",
                    color: "#1f171b"
                  }}
                >
                  <strong>{myFollowers.length}</strong> <span style={{ color: "#7a5c68" }}>Follower</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFollowBoxTab((prev: any) => (prev === "following" ? null : "following"))}
                  style={{
                    background: followBoxTab === "following" ? "#fce8ef" : "transparent",
                    border: followBoxTab === "following" ? "1px solid #f0cbd8" : "1px solid transparent",
                    borderRadius: "99px",
                    padding: "4px 12px",
                    fontSize: "0.82rem",
                    fontWeight: 800,
                    cursor: "pointer",
                    color: "#1f171b"
                  }}
                >
                  <strong>{followingUids.length}</strong> <span style={{ color: "#7a5c68" }}>Seguiti</span>
                </button>
              </div>

              {followBoxTab && (
                <div className="sk-card" style={{ textAlign: "left", padding: "12px", borderRadius: "20px", marginBottom: "12px", border: "1px solid #f0cbd8" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                    <strong style={{ fontSize: "0.88rem", color: "#9f1239" }}>
                      {followBoxTab === "followers" ? `I tuoi Follower (${myFollowers.length})` : `Persone che segui (${followingUids.length})`}
                    </strong>
                    <button
                      type="button"
                      onClick={() => setFollowBoxTab(null)}
                      style={{ background: "none", border: "none", color: "#7a5c68", fontWeight: 800, cursor: "pointer", fontSize: "0.85rem" }}
                    >
                      ✕
                    </button>
                  </div>
                  {(() => {
                    const items = followBoxTab === "followers"
                      ? myFollowers.map((f: any) => {
                          const full = communityUsers.find((c: any) => c.uid === f.uid);
                          return full || f;
                        })
                      : followingUids.map((uid: string) => {
                          const full = communityUsers.find((c: any) => c.uid === uid);
                          const fromFoll = myFollowers.find((f: any) => f.uid === uid);
                          return full || fromFoll || { uid, nick: "Utente Sakura" };
                        });

                    if (items.length === 0) {
                      return <p className="sk-muted" style={{ fontSize: "0.8rem", margin: 0 }}>Nessun utente in questo elenco al momento.</p>;
                    }

                    return (
                      <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                        {items.map((person: any) => (
                          <div
                            key={person.uid}
                            style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "6px 8px", borderRadius: "14px", background: "#fdf6f8" }}
                          >
                            <div style={{ display: "flex", alignItems: "center", gap: "8px", minWidth: 0 }}>
                              {person.avatar && person.avatar.startsWith("data:") ? (
                                <img src={person.avatar} alt="" style={{ width: "32px", height: "32px", borderRadius: "50%", objectFit: "cover" }} />
                              ) : (
                                <div style={{ width: "32px", height: "32px", borderRadius: "50%", background: "#fce8ef", color: "#e63973", fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.8rem" }}>
                                  {(person.nick || "S").slice(0, 1).toUpperCase()}
                                </div>
                              )}
                              <strong style={{ fontSize: "0.84rem", color: "#1f171b", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                {person.nick || "Utente Sakura"}
                              </strong>
                            </div>
                            <button
                              type="button"
                              className="sk-add-pill"
                              style={{ fontSize: "0.72rem", padding: "4px 10px" }}
                              onClick={() => {
                                setFollowBoxTab(null);
                                setViewingProfile(person);
                              }}
                            >
                              Vedi profilo
                            </button>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              )}
              {visibleFans.length === 0 ? (
                <div className="sk-card" style={{ textAlign: "center", padding: "16px", borderRadius: "22px" }}>
                  <p className="sk-muted">Nessun profilo corrispondente.</p>
                </div>
              ) : (
                visibleFans.map((u: any) => {
                  const isFollowing = followingUids.includes(u.uid);
                  const hasActiveStory = u.myStory && Date.now() - u.myStory.createdAt < 86400000;
                  return (
                    <div className="sk-row sk-community-fan" key={u.uid}>
                      <div className="sk-community-fan-avatar">
                        {u.avatar && u.avatar.startsWith("data:") ? (
                          <img src={u.avatar} alt={u.nick} style={{ width: "44px", height: "44px", borderRadius: "50%", objectFit: "cover", border: "2px solid #ffffff", display: "block" }} />
                        ) : (
                          <div style={{ width: "44px", height: "44px", borderRadius: "50%", background: "#fce8ef", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, color: "#e63973" }}>
                            {u.nick.slice(0, 1).toUpperCase()}
                          </div>
                        )}
                      </div>
                      <button type="button" className="sk-info sk-community-fan-profile" onClick={() => setViewingProfile(u)}>
                        <h3>{u.nick} {u.isPrivate ? "🔒" : ""}</h3>
                        <p>{hasActiveStory ? `✨ Sta guardando: ${u.myStory.dramaTitle}` : (u.isPrivate ? "Profilo privato" : `${(u.myDramas || []).length} titoli in lista`)}</p>
                      </button>
                      <button
                        className={`sk-pill ${isFollowing ? "active" : ""}`}
                        style={{ padding: "6px 14px", fontSize: "0.74rem" }}
                        type="button"
                        onClick={() => toggleFollowUser(u.uid)}
                      >
                        {isFollowing ? "Seguito" : "+ Segui"}
                      </button>
                    </div>
                  );
                })
              )}
            </>
          )}
        </section>
            {showStoryCreator && (
        <div className="sk-overlay" style={{ zIndex: 10025 }}>
          <div className="sk-modal">
            <button className="sk-back-btn" onClick={() => setShowStoryCreator(false)} title="Chiudi">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
            </button>
            <div style={{ paddingTop: "56px" }}>
              <h2 style={{ fontSize: "1.3rem", fontWeight: 900, marginBottom: "6px" }}>Pubblica una Storia (24h)</h2>
              <p className="sk-muted">Condividi una foto dalla galleria o il drama che stai guardando.</p>

              <div style={{ marginBottom: "12px" }}>
                <label className="sk-pill" style={{ display: "inline-flex", alignItems: "center", gap: "6px", padding: "8px 14px", fontSize: "0.78rem", cursor: "pointer" }}>
                  📷 Scegli foto dalla galleria
                  <input type="file" accept="image/*" style={{ display: "none" }} onChange={handleStoryPhotoUpload} />
                </label>
                {storyCustomImg && (
                  <div style={{ marginTop: "8px", display: "flex", alignItems: "center", gap: "10px" }}>
                    <img src={storyCustomImg} alt="Anteprima" style={{ width: "54px", height: "74px", borderRadius: "10px", objectFit: "cover", border: "2px solid #e63973" }} />
                    <button onClick={() => setStoryCustomImg("")} style={{ background: "none", border: "none", color: "#dc2626", fontSize: "0.76rem", fontWeight: 800, cursor: "pointer" }}>
                      Rimuovi foto
                    </button>
                  </div>
                )}
              </div>

              {myDramas.length > 0 && (
                <>
                  <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 800, color: "#8c1d40", marginBottom: "6px" }}>Collega a un titolo della tua raccolta (facoltativo)</label>
                  <select
                    value={storyDramaId || myDramas[0]?.id}
                    onChange={(e) => setStoryDramaId(Number(e.target.value))}
                    style={{ width: "100%", background: "#fdf6f8", color: "#1f171b", border: "1px solid #efd0dc", borderRadius: "12px", padding: "10px 12px", fontSize: "0.86rem", fontWeight: 700, marginBottom: "12px" }}
                  >
                    {myDramas.map((d: any) => (
                      <option key={d.id} value={d.id}>{d.title} (Ep. {getP(d.id).watched || 1}/{d.episodes})</option>
                    ))}
                  </select>
                </>
              )}

              <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 800, color: "#8c1d40", marginBottom: "6px" }}>Cosa ne pensi? (opzionale)</label>
              <input
                className="sk-area"
                placeholder="Es. Sto piangendo tantissimo 😭❤️..."
                value={storyCaption}
                onChange={(e) => setStoryCaption(e.target.value)}
              />
              <TagSuggestions value={storyCaption} users={communityUsers} myUid={user.uid} myNick={user.nick} onPick={setStoryCaption} />

              <button
                className="sk-btn-main"
                onClick={() => {
                  const chosen = myDramas.find((x: any) => x.id === (storyDramaId || myDramas[0]?.id)) || myDramas[0];
                  if (!chosen && !storyCustomImg) {
                    alert("Scegli prima una foto dalla galleria o aggiungi un drama!");
                    return;
                  }
                  const epNow = chosen ? (getP(chosen.id).watched || 1) : 1;
                  const item: StoryItem = {
                    dramaId: chosen ? chosen.id : 0,
                    dramaTitle: chosen ? chosen.title : "Sakura Moment",
                    dramaImage: storyCustomImg || chosen?.image || chosen?.backdrop || "",
                    epText: chosen ? `Episodio ${epNow} di ${chosen.episodes}` : "Storia dalla galleria",
                    caption: storyCaption.trim() || "In visione adesso ✨",
                    createdAt: Date.now()
                  };
                  setMyStory(item);
                  setStoryCaption("");
                  setStoryCustomImg("");
                  setShowStoryCreator(false);
                }}
              >
                ✨ Pubblica Storia sul Profilo
              </button>

              {myStory && (
                <button
                  onClick={() => { setMyStory(null); setShowStoryCreator(false); }}
                  style={{ width: "100%", background: "none", border: "none", color: "#dc2626", fontSize: "0.8rem", fontWeight: 800, marginTop: "12px", cursor: "pointer" }}
                >
                  Elimina Storia attuale
                </button>
              )}
            </div>
          </div>
        </div>
            )}
    </>
  );
}
