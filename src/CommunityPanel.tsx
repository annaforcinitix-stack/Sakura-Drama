import { useState } from "react";
import "./CommunityFeed.css";
import { CommunityPoll } from "./CommunityPoll";
import { TagSuggestions, TaggedText } from "./Tagging";
import { SakuraFlower, SakuraIcon } from "./SakuraHome";
import { communityClubs } from "./appTypes";
import type { StoryItem } from "./appTypes";

type CommunityPanelProps = Record<string, any>;

export function CommunityPanel(props: CommunityPanelProps) {
  const { addCommunityComment, avatar, clubDraft, clubFilter, communityCommentDrafts, communityFeedStatus, communityHeader, communityNotice, communityPostImage, communityPostLoading, communityPostSpoiler, communityPostSpoilerEpisode, communityPostText, communityPosts, communityUsers, communityView, composerOpen, confirmAction, dbFetch, deleteCommunityPost, fanQuery, followBoxTab, followingUids, getP, handleCommunityPostImage, handleStoryPhotoUpload, hasOwnStory, loadCommunity, loadCommunityPosts, loadPrivateInbox, myDramas, myFollowers, myStory, openCommunityComments, openCommunityReport, openPrivateChat, openStoryCreator, pollDraft, postDramaId, postInput, postMenu, preferenceUid, preferences, privateInboxLoading, publishCommunityPost, removePrivateChat, revealedCommunityPostIds, reviewDraft, savedFeed, setClubDraft, setClubFilter, setCommunityCommentDrafts, setCommunityNotice, setCommunityPostImage, setCommunityPostSpoiler, setCommunityPostSpoilerEpisode, setCommunityPostText, setCommunityPosts, setCommunityPreferences, setCommunityReplyTarget, setComposerOpen, setFanQuery, setFollowBoxTab, setMyStory, setOpenCommunityComments, setPollDraft, setPostDramaId, setPostMenu, setRevealedCommunityPostIds, setReviewDraft, setSavedFeed, setShowStoryCreator, setStoryCaption, setStoryCustomImg, setStoryDramaId, setViewingProfile, setViewingStory, shareApp, shareCommunityPost, shareablePostDramas, showCommunityView, showStoryCreator, storyCaption, storyCustomImg, storyDramaId, toggleCommunityLike, toggleCommentLike, toggleCommunityPreference, toggleFollowUser, visibleFans, visibleInbox, visiblePosts, user, blockedUids = [], removeUserFromApp, restoreUserToApp } = props;

  const { weeklyQuestion, setWeeklyQuestion } = props;
  const [postPanel, setPostPanel] = useState("");
  const tileStyle: any = { border: "1px solid #f0cbd8", background: "#fff7fa", borderRadius: 14, padding: "8px 4px", display: "grid", justifyItems: "center", gap: 3, font: "inherit", fontSize: ".72rem", fontWeight: 800, color: "#923653", cursor: "pointer" };
  const [following, setFollowing] = useState(false);
  const [filters, setFilters] = useState(false);
  const stories = communityUsers.filter((fan: any) => fan.uid !== user.uid && fan.myStory &&
    Date.now() - fan.myStory.createdAt < 86400000 && !preferences.hidden.includes(fan.uid));
  const fanName = (fan: any) => (typeof fan?.nick === "string" && fan.nick.trim() ? fan.nick : "Amica Sakura");
  const fanAvatar = (fan: any) => (typeof fan?.avatar === "string" ? fan.avatar : "");
  const posts = following ? visiblePosts.filter((post: any) => followingUids.includes(post.authorUid)) : visiblePosts;
  const unread = visibleInbox.some((item: any) => item.unreadCount > 0);
  const inFeed = communityView === "feed";
  const questions = [
    "Quale drama consiglieresti a chi non ne ha mai visto uno?",
    "Quale personaggio secondario meritava una storia tutta sua?",
    "Quale colonna sonora ti ha ricordato un drama dopo il finale?",
    "Quale drama vorresti poter rivedere per la prima volta?",
  ];
  const question = weeklyQuestion || questions[Math.floor(Date.now() / 604800000) % questions.length];

  const caption = (text: string) => (
    <p className="sf-caption"><TaggedText text={text} users={communityUsers} onOpenProfile={setViewingProfile} /></p>
  );
  const hasDraft = Boolean(communityPostText.trim() || communityPostImage || reviewDraft || pollDraft !== undefined);
  const weekly = (
    <button className="sf-week" type="button" onClick={() => {
      if (hasDraft && !weeklyQuestion) {
        setCommunityNotice("Completa il post in bozza prima di rispondere alla domanda.");
      } else {
        setWeeklyQuestion(question);
        if (!hasDraft) {
          setCommunityPostText("");
          setClubDraft("");
        }
      }
      setComposerOpen(true);
      requestAnimationFrame(() => postInput.current?.focus());
    }}>
      <small>Domanda della settimana</small>{question}
    </button>
  );
  if (blockedUids.includes(user.uid)) return (
    <section className="sk-card" style={{ textAlign: "center", padding: 32 }}>
      <h2>🌸 Account rimosso</h2>
      <p>Questo account è stato rimosso da Sakura Universe perché non rispettava le regole della Community.</p>
    </section>
  );
  return (
    <>
    <section className="sk-community sf" aria-labelledby="community-title">
      <header className="sf-head">
        {!inFeed && <button aria-label="Torna alla bacheca" onClick={() => showCommunityView("feed")}>←</button>}
        <h1 id="community-title" ref={communityHeader} tabIndex={-1}>Community</h1>
        <button aria-label="Amiche" aria-pressed={communityView === "fans"} onClick={() => showCommunityView(communityView === "fans" ? "feed" : "fans")}>
          <SakuraIcon name="community" />
        </button>
        <button aria-label={unread ? "Messaggi privati non letti" : "Messaggi privati"} aria-pressed={communityView === "messages"} onClick={() => showCommunityView(communityView === "messages" ? "feed" : "messages")}>
          <SakuraIcon name="mail" />
          {unread && <span className="sk-community-unread" />}
        </button>
      </header>
          <details className="sk-community-rules">
            <summary>Regole della Community</summary>
            <p>Rispetta gli altri fan, evita molestie e dati personali, segnala gli spoiler e indica l’episodio quando lo conosci. Usa «Segnala» per inviare un contenuto da verificare.</p>
          </details>

          {inFeed && (
            <section aria-label="Storie">
              <div className="sf-top">
                <div className="sf-own">
                  <button type="button" aria-label="La tua storia" onClick={() => {
                    if (hasOwnStory && myStory) setViewingStory({ uid: user.uid, nick: user.nick, avatar, story: myStory });
                    else openStoryCreator();
                  }}>
                    <img src={avatar || user.avatar || "/sakura-blossom.svg"} alt="" />
                    La tua storia
                  </button>
                  <button type="button" className="sf-add" aria-label={hasOwnStory ? "Aggiorna la tua storia" : "Crea storia"} onClick={openStoryCreator}>+</button>
                </div>
                {weekly}
              </div>
              {!!stories.length && <div className="sk-community-story-strip">
                {stories.map((fan: any) => (
                  <button
                    type="button"
                    className="sk-community-story"
                    data-seen={preferences.seen.includes(`${fan.uid}:${fan.myStory.createdAt}`)}
                    key={fan.uid}
                    aria-label={`Storia di ${fanName(fan)}`}
                    onClick={() => {
                      const storyKey = `${fan.uid}:${fan.myStory.createdAt}`;
                      if (!preferences.seen.includes(storyKey)) toggleCommunityPreference("seen", storyKey);
                      setViewingStory({ uid: fan.uid, nick: fanName(fan), avatar: fanAvatar(fan), story: fan.myStory });
                    }}
                  >
                    <span className="sk-community-story-ring">
                      {(fan.myStory.dramaImage || fanAvatar(fan)) ? <img src={fan.myStory.dramaImage || fanAvatar(fan)} alt="" /> : fanName(fan).slice(0, 1).toUpperCase()}
                    </span>
                    <span className="sk-community-story-name">{fanName(fan)}</span>
                  </button>
                ))}
              </div>}
            </section>
          )}

          {communityNotice && <p className="sk-community-notice" role="status">{communityNotice}</p>}
          {inFeed && (
            <>

              <div className="sf-tabs">
                <button aria-pressed={following} onClick={() => setFollowing(true)}>Seguiti</button>
                <button aria-pressed={!following} onClick={() => setFollowing(false)}>Per te</button>
                <button aria-expanded={filters} onClick={() => setFilters(!filters)}>
                  <SakuraIcon name="sliders" /> Filtri{(clubFilter || savedFeed) && " •"}
                </button>
              </div>
              {filters && <div className="sf-filters">
                  <button type="button" aria-pressed={!clubFilter} onClick={() => setClubFilter("")}>Tutti i petali</button>
                  {communityClubs.map(([id, label]) => <button key={id} type="button"
                    aria-pressed={clubFilter === id} onClick={() => setClubFilter(id)}>{label}</button>)}
                <button type="button" className="sk-sec-link" aria-pressed={savedFeed} onClick={() => setSavedFeed(!savedFeed)}>Salvati</button>
                <button type="button" className="sk-sec-link" onClick={() => void loadCommunityPosts()}>Aggiorna</button>

              </div>}
              {(savedFeed || clubFilter) && <button className="sf-reset" onClick={() => {setSavedFeed(false); setClubFilter("");}}>
                {[savedFeed && "Salvati", communityClubs.find(([id]) => id === clubFilter)?.[1]].filter(Boolean).join(" · ")} ×
              </button>}
              {!composerOpen && <button className="sf-write" aria-label={reviewDraft ? "Riprendi recensione" : "Nuovo post"} onClick={() => {
                if (!communityPostText.trim() && !reviewDraft && !communityPostImage && pollDraft === undefined) setClubDraft(clubFilter);
                setComposerOpen(true);
              }}><SakuraIcon name="feather" /></button>}
              <form className="sk-community-composer" hidden={!composerOpen} style={{ order: 5, background: "#fffafd", border: "1px solid #f0cbd8", borderRadius: 22, padding: 14 }} onSubmit={(event) => { event.preventDefault(); void publishCommunityPost(); }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
                  <button type="button" aria-label="Chiudi" onClick={() => { if (!hasDraft) setWeeklyQuestion(""); setCommunityNotice(""); setComposerOpen(false); }} style={{ background: "none", border: 0, fontSize: "1.2rem", cursor: "pointer", color: "#923653", padding: 4 }}>✕</button>
                  <strong style={{ flex: 1, textAlign: "center", fontSize: "1.05rem" }}>{reviewDraft ? "Mini-recensione" : weeklyQuestion ? "Risposta della settimana" : "Nuovo post"}</strong>
                  <button type="submit" className="sk-btn-main" style={{ width: "auto", padding: "8px 16px", borderRadius: 99 }} disabled={communityPostLoading || (!communityPostText.trim() && (Boolean(reviewDraft) || pollDraft !== undefined || !communityPostImage))}>{communityPostLoading ? "…" : "Pubblica"}</button>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                  <span style={{ width: 42, height: 42, borderRadius: "50%", overflow: "hidden", flex: "none", display: "grid", placeItems: "center", background: "#fce8ef" }}>{avatar ? <img src={avatar} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <SakuraFlower />}</span>
                  <div><strong>{user.nick}</strong>{reviewDraft && <div className="sk-muted">{reviewDraft.title}</div>}</div>
                </div>
                <textarea ref={postInput} id="community-post-text" aria-label="Testo del post" value={communityPostText} onChange={(event) => setCommunityPostText(event.target.value)} placeholder={pollDraft !== undefined ? "Domanda del sondaggio…" : weeklyQuestion ? "Scrivi la tua risposta…" : "A cosa stai pensando?"} rows={4} maxLength={1000} style={{ width: "100%", boxSizing: "border-box", border: "1px solid #efd0dc", borderRadius: 16, padding: 12, font: "inherit", fontSize: "1rem", background: "#fff", color: "#34212a", resize: "vertical" }} />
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

              {communityFeedStatus === "error" && <button onClick={() => void loadCommunityPosts()}>Caricamento non riuscito. Riprova</button>}
              {!posts.length && communityFeedStatus === "loading" && <p role="status">Caricamento dei post…</p>}
              {!posts.length && communityFeedStatus === "ready" && (
                <p className="sk-muted">{savedFeed || clubFilter ? "Nessun post con questi filtri." : following ? "Nessun post dalle persone che segui." : "Ancora nessun post. Tocca la piuma per scrivere il primo."}</p>
              )}
              {posts.map((post: any) => {
                const legacy = questions.find(q => post.text?.startsWith(`🌸 Domanda della settimana: ${q}\n\n`));
                const answer = legacy ? post.text.slice(post.text.indexOf("\n\n") + 2) : post.text;
                return (
                  <article key={post.id} className="sk-community-post" id={`community-post-${post.id}`}>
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
                        <div className="sk-muted">{new Date(post.createdAt).toLocaleString("it-IT", { dateStyle: "short", timeStyle: "short" })} {communityClubs.find(([id]) => id === post.club)?.[1]}</div>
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
                  {(post.weeklyQuestion || legacy) && <small className="sf-answer">🌸 Risposta della settimana</small>}
                  {post.kind === "review" && <p className="sk-muted">Mini-recensione</p>}
                  {typeof post.drama?.title === "string" && Number.isSafeInteger(post.drama.id) && post.drama.id !== 0 && (post.drama.id < 0 ? <span className="sk-add-pill">{post.drama.title}</span> :
                    <a className="sk-add-pill sk-community-linked-title" href={`https://www.themoviedb.org/tv/${post.drama.id}`}
                      target="_blank" rel="noreferrer">{post.drama.title}</a>)}
                  {post.text && (!post.imageUrl || post.poll) && caption(answer)}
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
                    <img src={post.imageUrl} alt="Foto del post" className="sf-photo" />
                  )}
                </>
              )}
                    <div className="sk-community-post-actions">
                      <button type="button" aria-label="Mi piace" aria-pressed={!!post.likes?.[user.uid]} onClick={() => toggleCommunityLike(post)}>
                        <SakuraIcon name="heart" /> {Object.values(post.likes || {}).filter(Boolean).length}
                      </button>
                      <button
                        type="button"
                        aria-label="Commenta" aria-expanded={openCommunityComments === post.id && (!post.spoiler || revealedCommunityPostIds.includes(post.id))}
                        aria-controls={`community-comments-${post.id}`}
                        disabled={post.spoiler && !revealedCommunityPostIds.includes(post.id)}
                        onClick={() => setOpenCommunityComments((current: any) => current === post.id ? null : post.id)}
                      >
                        <SakuraIcon name="comment" /> {Object.keys(post.comments || {}).length}
                      </button>
                      <button aria-label="Condividi" onClick={() => void shareCommunityPost(post)}><SakuraIcon name="share" /></button>
                      <button aria-label="Salva" aria-pressed={preferences.saved.includes(post.id)} onClick={() => toggleCommunityPreference("saved", post.id)}><SakuraIcon name="bookmark" /></button>
                    </div>
                    {post.text && post.imageUrl && !post.poll && (!post.spoiler || revealedCommunityPostIds.includes(post.id)) &&
                      caption(answer)}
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

                );
              })}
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
                              {fanAvatar(person).startsWith("data:") ? (
                                <img src={person.avatar} alt="" style={{ width: "32px", height: "32px", borderRadius: "50%", objectFit: "cover" }} />
                              ) : (
                                <div style={{ width: "32px", height: "32px", borderRadius: "50%", background: "#fce8ef", color: "#e63973", fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.8rem" }}>
                                  {fanName(person).slice(0, 1).toUpperCase()}
                                </div>
                              )}
                              <strong style={{ fontSize: "0.84rem", color: "#1f171b", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                {fanName(person)}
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
                  const name = fanName(u);
                  const avatar = fanAvatar(u);
                  const dramaCount = Array.isArray(u.myDramas) ? u.myDramas.length : (u.myDramas && typeof u.myDramas === "object" ? Object.keys(u.myDramas).length : 0);
                  const isFollowing = followingUids.includes(u.uid);
                  const hasActiveStory = u.myStory && Date.now() - u.myStory.createdAt < 86400000;
                  return (
                    <div className="sk-row sk-community-fan" key={u.uid}>
                      <div className="sk-community-fan-avatar">
                        {avatar.startsWith("data:") ? (
                          <img src={avatar} alt={name} style={{ width: "44px", height: "44px", borderRadius: "50%", objectFit: "cover", border: "2px solid #ffffff", display: "block" }} />
                        ) : (
                          <div style={{ width: "44px", height: "44px", borderRadius: "50%", background: "#fce8ef", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, color: "#e63973" }}>
                            {name.slice(0, 1).toUpperCase()}
                          </div>
                        )}
                      </div>
                      <button type="button" className="sk-info sk-community-fan-profile" onClick={() => setViewingProfile(u)}>
                        <h3>{name} {u.isPrivate ? "🔒" : ""}{u.isBlocked ? " · Rimossa" : ""}</h3>
                        <p>{hasActiveStory ? `✨ Sta guardando: ${u.myStory.dramaTitle}` : (u.isPrivate ? "Profilo privato" : `${dramaCount} titoli in lista`)}</p>
                      </button>
                      <button
                        className={`sk-pill ${isFollowing ? "active" : ""}`}
                        style={{ padding: "6px 14px", fontSize: "0.74rem" }}
                        type="button"
                        onClick={() => toggleFollowUser(u.uid)}
                      >
                        {isFollowing ? "Seguito" : "+ Segui"}
                      </button>
                      {user.nick === "Sakura86" && (u.isBlocked
                        ? <button type="button" className="sk-pill" style={{ padding: "6px 12px", fontSize: "0.74rem" }} onClick={() => restoreUserToApp(u)}>Ripristina</button>
                        : <button type="button" className="sk-pill" style={{ padding: "6px 12px", fontSize: "0.74rem", color: "#be123c" }} onClick={() => removeUserFromApp(u)}>🗑️ Rimuovi</button>)}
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
