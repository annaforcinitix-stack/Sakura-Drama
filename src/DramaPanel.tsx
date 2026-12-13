import { useState } from "react";
import { DramaReview } from "./DramaReview";
import { SeasonEpisodes } from "./SeasonEpisodes";
import { DramaSheet } from "./DramaSheet";
import { SakuraFlower, SakuraIcon } from "./SakuraHome";
import { MOOD_TAGS, providerModes } from "./appTypes";

type DramaPanelProps = Record<string, any>;

export function DramaPanel(props: DramaPanelProps) {
  const { addDramaToFolder, addEp, automaticReviewTranslation, avatar, catalogApi, chatEp, chatMsgs, chatSpoiler, chatText, communityPostImage, communityPostText, confirmAction, dbFetch, detailArtwork, displayedDramaTitle, dramaListsDialog, dramaSection, folders, getImg, getP, lastActor, loadChat, markUpToEpisode, myDramas, navigate, openActor, openCommunityReport, openDrama, personal, postInput, preferences, revealedIds, saveDrama, selected, selectedDramaTags, sendChat, sendingChat, setChatEp, setChatSpoiler, setChatText, setClubDraft, setClubFilter, setCommunityPostImage, setCommunityPostSpoiler, setCommunityPostSpoilerEpisode, setCommunityPostText, setCommunityView, setComposerOpen, setLastActor, setMyDramas, setP, setPollDraft, setRevealedIds, setReviewDraft, setSavedFeed, setSelected, setSelectedActor, showDramaSection, strictSpoilers, toggleDramaWatchlist, toggleEpisode, toggleFolder, user, watchedEpisodes } = props;
  const [expandedSynopsisFor, setExpandedSynopsisFor] = useState<number | null>(null);
  const synopsisExpanded = expandedSynopsisFor === selected?.id;
  return (
    <>
      {selected && (
        <DramaSheet dramaId={selected.id}>
          <div className="sk-drama-hero">
            <button type="button" className="sk-drama-close" onClick={() => {
              setSelected(null);
              if (lastActor) {
                setSelectedActor(lastActor);
                setLastActor(null);
              }
            }} aria-label="Torna indietro">‹</button>
            <div className="sk-detail-banner">
              {detailArtwork.url && <img key={detailArtwork.url} src={detailArtwork.url} alt="" onError={(event) => { event.currentTarget.hidden = true; }} />}
              <div className="sk-detail-banner-grad" />
            </div>
            <header className="sk-drama-header">
              {selected.image && <img className="sk-drama-title-poster" src={selected.image} alt=""
                onError={(event) => { event.currentTarget.hidden = true; }} />}
              <div>
              <h2 id="sk-drama-title">{displayedDramaTitle}</h2>
              {selected.originalTitle && selected.originalTitle !== displayedDramaTitle && <p>{selected.originalTitle}</p>}
              <p>{[selected.firstAir?.slice(0, 4), selected.country, `${selected.episodes} ep.`].filter(Boolean).join(" · ")}</p>
              {selected.score && <p>TMDb · {selected.score}/10{selected.voteCount !== undefined ? ` · ${selected.voteCount.toLocaleString("it-IT")} voti` : ""}</p>}
              {(selected.runtime || selected.broadcastStatus || selected.italyRating) && <p>{[
                selected.runtime ? `${selected.runtime} min/ep.` : "",
                selected.italyRating ? `Classificazione Italia · ${selected.italyRating}` : "",
                ({ "Returning Series": "In corso", "Ended": "Concluso", "Canceled": "Cancellato",
                  "In Production": "In produzione", "Planned": "In arrivo" } as Record<string, string>)[selected.broadcastStatus || ""],
              ].filter(Boolean).join(" · ")}</p>}
              </div>
            </header>
          </div>
          <div className="sk-drama-content">
            <div className="sk-drama-actions">
              {(() => {
                const progress = getP(selected.id);
                const watched = watchedEpisodes(progress);
                const nextEpisode = Array.from({ length: selected.episodes }, (_, i) => i + 1)
                  .find((episode) => !watched.includes(episode));
                const completed = selected.episodes > 0 && progress.watched >= selected.episodes;
                if (completed) return <button type="button" className="sk-drama-primary"
                  onClick={() => showDramaSection("episodi", true)}>Completato · Rewatch</button>;
                if (progress.watched > 0 && nextEpisode) return <button type="button" className="sk-drama-primary"
                  onClick={() => showDramaSection("episodi", true)}>Continua · Ep. {nextEpisode}</button>;
                if (progress.watchlist) return <button type="button" className="sk-drama-primary"
                  onClick={() => showDramaSection("episodi", true)}>Inizia · Ep. 1</button>;
                return null;
              })()}
              <button type="button" className="sk-drama-primary" aria-haspopup="dialog"
                onClick={() => dramaListsDialog.current?.showModal()}>Salva nelle liste</button>
              <button type="button" className="sk-drama-link" aria-pressed={getP(selected.id).favorite}
                onClick={() => { saveDrama(selected); setP(selected.id, (progress: any) => ({ favorite: !progress.favorite })); }}>Preferiti</button>
              {(!["Ended", "Canceled"].includes(selected.broadcastStatus || "") || personal.followsEpisode(selected.id)) && <button type="button" className="sk-drama-link" aria-pressed={personal.followsEpisode(selected.id)}
                onClick={() => { saveDrama(selected); personal.toggleEpisode(selected.id); }}>Promemoria episodi</button>}
              {selected.trailerKey && <a className="sk-drama-link" href={`https://www.youtube.com/watch?v=${encodeURIComponent(selected.trailerKey)}`}
                target="_blank" rel="noreferrer">Guarda il trailer</a>}
            </div>
            {(personal.upcoming(selected)?.air_date || selected.nextAirDate) && <p className="sk-drama-description">
              Prossima uscita · {(personal.upcoming(selected)?.air_date || selected.nextAirDate)?.split("-").reverse().join("/")}
            </p>}
            {(() => {
              const progress = getP(selected.id);
              const status = progress.abandoned ? "Abbandonato" : progress.paused ? "In pausa" :
                selected.episodes > 0 && progress.watched >= selected.episodes ? "Completato" :
                progress.watched > 0 ? "In visione" : progress.watchlist ? "Da iniziare" : "";
              const summary = [status, progress.watched > 0 && selected.episodes > 0 ? `${progress.watched}/${selected.episodes} episodi visti` : "",
                ...(progress.folders || []).filter((folder: any) => folders.includes(folder))].filter(Boolean).join(" · ");
              return summary && <p className="sk-drama-description">{summary}</p>;
            })()}
            <nav className="sk-drama-nav" aria-label="Sezioni della scheda" role="tablist">
              {([["panoramica", "Panoramica"], ["cast", "Cast"], ["episodi", "Episodi"], ["ost", "OST"],
                ["recensioni", "Recensioni"], ["fan", "Discussione"]]).map(([id, label]) => (
                <button type="button" key={id} role="tab" aria-selected={dramaSection === id}
                  aria-controls={`sk-drama-panel-${id}`} onClick={() => showDramaSection(id)}>{label}</button>
              ))}
            </nav>
            <section id="sk-drama-panel-panoramica" className="sk-drama-section" role="tabpanel" aria-label="Panoramica" tabIndex={-1} hidden={dramaSection !== "panoramica"}>

            <div className="sk-card" style={{ padding: "12px", borderRadius: "22px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                <h3 className="sk-drama-section-title">Dove vederlo in Italia</h3>
                {selected.watchLink && (
                  <a href={selected.watchLink} target="_blank" rel="noreferrer" className="sk-drama-inline-link">
                    Disponibilità su TMDb
                  </a>
                )}
              </div>
              {selected.providers && selected.providers.length > 0 ? (
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "8px" }}>
                  {selected.providers.map((pr: any) => (
                    <div key={`${pr.provider_name}:${pr.mode || ""}`} style={{ display: "flex", alignItems: "center", gap: "6px", background: "#fdf6f8", border: "1px solid #efd0dc", padding: "5px 10px", borderRadius: "99px" }}>
                      {pr.logo_path && <img src={getImg(pr.logo_path, "w92")} alt={pr.provider_name} style={{ width: "20px", height: "20px", borderRadius: "50%" }} />}
                      <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "#1f171b" }}>{pr.provider_name}{pr.mode ? ` · ${providerModes[pr.mode as keyof typeof providerModes]}` : ""}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ fontSize: "0.76rem", color: "#7a5c68", marginBottom: "8px" }}>Disponibilità in streaming non segnalata per l’Italia.</p>
              )}
              <p className="sk-muted">Ricerca esterna</p>
              <div className="sk-drama-provider-links">
                <a className="sk-drama-link" href={`https://www.viki.com/search?q=${encodeURIComponent(selected.title)}`} target="_blank" rel="noreferrer">Cerca su Viki</a>
              </div>
            </div>
            <h3 id="sk-drama-panoramica" className="sk-drama-section-title" tabIndex={-1}>Trama</h3>
            <p className={synopsisExpanded ? "sk-drama-description" : "sk-drama-description sk-drama-synopsis-clamp"}>{selected.description}</p>
            {selected.description && selected.description.length > 280 && (
              <button type="button" className="sk-sec-link" aria-expanded={synopsisExpanded}
                onClick={() => setExpandedSynopsisFor(synopsisExpanded ? null : selected.id)}>
                {synopsisExpanded ? "Mostra meno" : "Leggi tutta la trama"}
              </button>
            )}
            {selectedDramaTags.length > 0 && <ul className="sk-drama-tags" aria-label="Generi e temi">
              {selectedDramaTags.map((tag: any) => <li key={tag}>{tag}</li>)}
            </ul>}

            {dramaSection === "panoramica" && selected.cast?.length ? (
              <div><h3 className="sk-drama-section-title">Cast principale</h3>
            {selected.cast && selected.cast.length > 0 && (
              <div className="sk-drama-cast" aria-label="Cast">
                {selected.cast.slice(0, 5).map((actor: any) => (
                  <button type="button" key={`${actor.id ?? actor.name}:${actor.character || ""}`} onClick={() => openActor(actor)}>
                    <span className="sk-drama-actor-photo">
                      {actor.profile_path ? <img src={getImg(actor.profile_path, "w185")} alt="" loading="lazy"
                        onError={(event) => { event.currentTarget.hidden = true; }} /> : <SakuraIcon name="profile" />}
                    </span>
                    {actor.name}
                    {actor.original_name && actor.original_name !== actor.name && <small>{actor.original_name}</small>}
                    {actor.character && <small className="sk-actor-role">{actor.character}</small>}
                  </button>
                ))}
              </div>
            )}

              <button type="button" className="sk-sec-link" onClick={() => showDramaSection("cast", true)}>Vedi tutto il cast</button>
              </div>
            ) : null}
            {selected.similar && selected.similar.length > 0 && (
              <div style={{ marginTop: "8px", borderTop: "1px solid #efd0dc", paddingTop: "12px" }}>
                <strong style={{ display: "block", fontSize: "0.88rem", color: "#e63973", marginBottom: "8px" }}>Se ti è piaciuto, guarda anche</strong>
                <div className="sk-carousel" style={{ marginBottom: 0 }}>
                  {selected.similar.map((sim: any) => (
                    <button type="button" className="sk-poster" key={sim.id} style={{ width: "92px" }}
                      aria-label={`Apri ${sim.title}`} onClick={() => openDrama(sim)}>
                      <img src={sim.image} alt="" loading="lazy" style={{ width: "92px", height: "136px" }} />
                    </button>
                  ))}
                </div>
              </div>
            )}

            </section>
            <section id="sk-drama-panel-cast" className="sk-drama-section" role="tabpanel" aria-label="Cast" tabIndex={-1} hidden={dramaSection !== "cast"}>
            <h3 className="sk-drama-section-title">Cast</h3>
            {!selected.cast?.length && <p className="sk-muted">Cast non disponibile.</p>}
            {selected.cast && selected.cast.length > 0 && (
              <div className="sk-drama-cast" aria-label="Cast">
                {selected.cast.map((actor: any) => (
                  <button type="button" key={`${actor.id ?? actor.name}:${actor.character || ""}`} onClick={() => openActor(actor)}>
                    <span className="sk-drama-actor-photo">
                      {actor.profile_path ? <img src={getImg(actor.profile_path, "w185")} alt="" loading="lazy"
                        onError={(event) => { event.currentTarget.hidden = true; }} /> : <SakuraIcon name="profile" />}
                    </span>
                    {actor.name}
                    {actor.original_name && actor.original_name !== actor.name && <small>{actor.original_name}</small>}
                    {actor.character && <small className="sk-actor-role">{actor.character}</small>}
                  </button>
                ))}
              </div>
            )}

            </section>
            <section id="sk-drama-panel-episodi" className="sk-drama-section" role="tabpanel" aria-label="Episodi" tabIndex={-1} hidden={dramaSection !== "episodi"}>
                        <div className="sk-card" style={{ padding: "14px", borderRadius: "24px", marginBottom: "12px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "6px", marginBottom: "8px", flexWrap: "wrap" }}>
                <h3 id="sk-drama-episodi" className="sk-drama-section-title" tabIndex={-1}>Episodi ({getP(selected.id).watched}/{selected.episodes})</h3>
                <div style={{ display: "flex", gap: "6px" }}>
                  {getP(selected.id).watched < selected.episodes && (
                    <button className="sk-pill" style={{ fontSize: "0.7rem", padding: "4px 9px" }} onClick={() => addEp(selected)}>
                      +1 Ep.
                    </button>
                  )}
                  {selected.episodes > 16 && (
                    <button
                      className="sk-pill"
                      style={{ fontSize: "0.7rem", padding: "4px 9px" }}
                      onClick={() => {
                        const val = Number(window.prompt(`Segna visti da Ep. 1 fino a (max ${selected.episodes}):`, String(getP(selected.id).watched || 12)));
                        if (val > 0 && val <= selected.episodes) markUpToEpisode(selected, val);
                      }}
                    >
                      Fino a...
                    </button>
                  )}
                  <button className="sk-add-pill" style={{ fontSize: "0.7rem", padding: "4px 10px" }} onClick={() => {
                    const allDone = getP(selected.id).watched === selected.episodes;
                    const nextList = allDone ? [] : Array.from({ length: selected.episodes }, (_, i) => i + 1);
                    setP(selected.id, { watchedList: nextList, watched: nextList.length, watchlist: false });
                  }}>
                    {getP(selected.id).watched === selected.episodes ? "Azzera" : "Tutti visti"}
                  </button>
                </div>
              </div>

              <div style={{ height: "6px", background: "#fce8ef", borderRadius: "99px", overflow: "hidden", marginBottom: "10px" }}>
                <div style={{ height: "100%", width: `${Math.round((getP(selected.id).watched / Math.max(1, selected.episodes)) * 100)}%`, background: "linear-gradient(90deg, #e63973, #ff7aa8)", transition: "width 0.25s ease" }} />
              </div>
              {(() => {
                const watched = watchedEpisodes(getP(selected.id));
                const nextEpisode = Array.from({ length: selected.episodes }, (_, i) => i + 1)
                  .find((episode) => !watched.includes(episode));
                return <p className="sk-muted" style={{ margin: 0 }}>
                  {selected.episodes > 0 && getP(selected.id).watched >= selected.episodes
                    ? "Serie completata. Puoi iniziare un rewatch qui sotto."
                    : nextEpisode ? `Prossimo episodio da vedere · Ep. ${nextEpisode}` : "Nessun episodio disponibile."}
                </p>;
              })()}


            </div>

            <SeasonEpisodes key={selected.id} id={selected.id} fallback={<div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "6px" }}>
                {Array.from({ length: selected.episodes }, (_, i) => i + 1).map((ep) => {
                  const p = getP(selected.id);
                  const done = p.watchedList && p.watchedList.length > 0 ? p.watchedList.includes(ep) : ep <= p.watched;
                  return (
                    <button key={ep} onClick={() => toggleEpisode(selected, ep)} style={{ padding: "7px 2px", borderRadius: "12px", border: done ? "none" : "1px solid #efd0dc", fontSize: "0.74rem", fontWeight: 800, background: done ? "#e63973" : "#fdf6f8", color: done ? "#ffffff" : "#1f171b", cursor: "pointer" }}>
                      {done ? `✓ ${ep}` : ep}
                    </button>
                  );
                })}
              </div>} watched={watchedEpisodes(getP(selected.id))}
              watchedSpecials={getP(selected.id).watchedSpecials || []}
              loadSeasons={catalogApi.loadSeasons} loadEpisodes={catalogApi.loadSeasonEpisodes}
              onToggle={(episode) => toggleEpisode(selected, episode)}
              onToggleSpecial={(episode) => {
                saveDrama(selected);
                setP(selected.id, (progress: any) => {
                  const specials = progress.watchedSpecials || [];
                  return { watchedSpecials: specials.includes(episode) ? specials.filter((item: any) => item !== episode) : [...specials, episode] };
                });
              }}
              onDiscuss={(episode) => {
                setChatEp(`Ep. ${episode}`);
                showDramaSection("fan", true);
              }} />

            {(() => {
              const progress = getP(selected.id);
              const rewatch = progress.rewatch;
              const episodeCount = selected.episodes;
              if (!rewatch && (episodeCount < 1 || progress.watched < episodeCount)) return null;
              const changeRewatch = (change: number) => setP(selected.id, (current: any) => current.rewatch && current.rewatch.watched === rewatch?.watched ? {
                rewatch: {
                  ...current.rewatch,
                  watched: Math.min(current.rewatch.episodeCount, Math.max(0, current.rewatch.watched + change)),
                },
              } : {});
              return <section className="sk-season-episodes" aria-label="Rewatch">
                <h3 className="sk-drama-section-title">Rewatch</h3>
                {progress.rewatches ? <p className="sk-muted">Rewatch completati · {progress.rewatches}</p> : null}
                {!rewatch ? <button type="button" className="sk-add-pill"
                  onClick={() => {
                    saveDrama(selected);
                    setP(selected.id, (current: any) => current.rewatch ? {} : { rewatch: { watched: 0, episodeCount } });
                  }}>
                  Inizia rewatch
                </button> : <>
                  <p>{rewatch.watched} di {rewatch.episodeCount} episodi rivisti</p>
                  <div className="sk-season-actions">
                    {rewatch.watched < rewatch.episodeCount ? <button type="button" className="sk-add-pill" onClick={() => changeRewatch(1)}>
                      Segna rivisto episodio {rewatch.watched + 1}
                    </button> : <button type="button" className="sk-catalog-button" onClick={() => setP(selected.id, (current: any) =>
                      current.rewatch && current.rewatch.watched === current.rewatch.episodeCount
                        ? { rewatch: undefined, rewatches: (current.rewatches || 0) + 1 } : {})}>
                      Completa rewatch
                    </button>}
                    {rewatch.watched > 0 && <button type="button" className="sk-sec-link" onClick={() => changeRewatch(-1)}>Annulla ultimo episodio rivisto</button>}
                    <button type="button" className="sk-sec-link" onClick={async () => {
                      if (await confirmAction("Interrompere questo rewatch? La prima visione e i rewatch completati restano nella raccolta.")) {
                        setP(selected.id, { rewatch: undefined });
                      }
                    }}>Interrompi rewatch</button>
                  </div>
                </>}
              </section>;
            })()}

            </section>
            <section id="sk-drama-panel-ost" className="sk-drama-section" role="tabpanel" aria-label="OST" tabIndex={-1} hidden={dramaSection !== "ost"}>
            <div className="sk-card">
              <h3 className="sk-drama-section-title" id="sk-drama-ost" tabIndex={-1}>Colonna sonora</h3>
              <p className="sk-muted">I collegamenti aprono il servizio musicale esterno.</p>
              <div className="sk-drama-provider-links">
                <a className="sk-drama-link" href={`https://www.youtube.com/results?search_query=${encodeURIComponent(selected.title + " OST full playlist")}`} target="_blank" rel="noreferrer">OST su YouTube</a>
                <a className="sk-drama-link" href={`https://open.spotify.com/search/${encodeURIComponent(selected.title + " OST")}`} target="_blank" rel="noreferrer">OST su Spotify</a>
              </div>
            </div>
            </section>
            <section id="sk-drama-panel-recensioni" className="sk-drama-section" role="tabpanel" aria-label="Recensioni" tabIndex={-1} hidden={dramaSection !== "recensioni"}>
                        <div className="sk-card" style={{ padding: "14px", borderRadius: "24px", marginBottom: "12px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                <h3 className="sk-drama-section-title">Il tuo voto su 5 cuori</h3>
                <div style={{ display: "flex", gap: "5px" }}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      onClick={() => setP(selected.id, { rating: getP(selected.id).rating === star ? 0 : star })}
                      style={{ background: "none", border: "none", fontSize: "1.25rem", cursor: "pointer", padding: 0, color: star <= (getP(selected.id).rating || 0) ? "#e63973" : "#ebd0db" }}
                    >
                      ♥
                    </button>
                  ))}
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "6px" }}>
                {MOOD_TAGS.map((tag: any) => {
                  const activeMood = getP(selected.id).mood === tag;
                  return (
                    <button
                      key={tag}
                      className={`sk-pill ${activeMood ? "active" : ""}`}
                      style={{ padding: "6px 8px", fontSize: "0.72rem", textAlign: "center", justifyContent: "center" }}
                      onClick={() => setP(selected.id, { mood: activeMood ? "" : tag })}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="sk-private-review">
              Mini-recensione privata
              <small>Il tuo parere, visibile solo a te.</small>
              <textarea className="sk-area" maxLength={600} rows={3}
                value={getP(selected.id).privateReview || ""}
                onChange={(event) => {
                  saveDrama(selected);
                  setP(selected.id, { privateReview: event.target.value });
                }} />
            </label>
            <button type="button" className="sk-sec-link" onClick={async () => {
              if ((communityPostText.trim() || communityPostImage) &&
                !await confirmAction("Sostituire la bozza aperta con una nuova mini-recensione pubblica?")) return;
              setReviewDraft({ id: selected.id, title: selected.title });
              setPollDraft(undefined);
              setClubDraft("");
              setClubFilter("");
              setCommunityPostText("");
              setCommunityPostImage("");
              setCommunityPostSpoiler(false);
              setCommunityPostSpoilerEpisode("");
              setSavedFeed(false);
              setCommunityView("feed");
              setComposerOpen(true);
              setSelected(null);
              navigate("Community");
              window.requestAnimationFrame(() => postInput.current?.focus());
            }}>Scrivi una mini-recensione pubblica</button>

            <input
              className="sk-area"
              style={{ borderRadius: "16px", padding: "10px 14px", fontSize: "0.82rem", marginBottom: "12px" }}
              aria-label="Nota privata"
              placeholder="Nota privata · appunti su questo titolo"
              value={getP(selected.id).note}
              onChange={(e) => setP(selected.id, { note: e.target.value })}
            />

            {!selected.reviews?.length && <p className="sk-muted">Nessuna recensione del pubblico disponibile.</p>}
            {selected.reviews && selected.reviews.length > 0 && (
              <div style={{ marginTop: "12px", borderTop: "1px solid #efd0dc", paddingTop: "12px" }}>
                <h3 id="sk-drama-recensioni" tabIndex={-1} className="sk-drama-section-title">Recensioni del pubblico</h3>
                <p className="sk-muted">Recensioni da TMDb, in lingua originale. Possono contenere spoiler.</p>
                <div className="sk-external-reviews" key={selected.id}>
                  {selected.reviews.map((review: any, index: any) => (
                    <DramaReview key={`${review.id || index}:${review.content}`} review={review}
                      automatic={automaticReviewTranslation} />
                  ))}
                </div>
              </div>
            )}
                        
            </section>
            <section id="sk-drama-panel-fan" className="sk-drama-section" role="tabpanel" aria-label="Discussione" tabIndex={-1} hidden={dramaSection !== "fan"}>
<div style={{ marginTop: "14px", borderTop: "1px solid #efd0dc", paddingTop: "12px" }}>
  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
    <h3 id="sk-drama-fan" className="sk-drama-section-title" tabIndex={-1}>Discussione fan</h3>
    {user && (
      <button
        onClick={() => loadChat(selected.id)}
        style={{ background: "none", border: "none", color: "#7a5c68", fontSize: "0.75rem", fontWeight: 700, cursor: "pointer" }}
      >
        Aggiorna
      </button>
    )}
  </div>

  {!user ? (
    <p className="sk-muted" style={{ fontSize: "0.82rem" }}>
      Accedi o registrati per leggere e partecipare alla discussione.
    </p>
  ) : (
    <>
      <div style={{ display: "flex", gap: "6px", marginBottom: "6px" }}>
        <div className="sk-discussion-identity">
          {avatar || user.avatar ? <img src={avatar || user.avatar} alt="" /> : <SakuraFlower />}
          <span>Commenti come <strong>{user.nick}</strong></span>
        </div>
        <select
          aria-label="Episodio della discussione"
          disabled={sendingChat}
          value={chatEp}
          onChange={(e) => setChatEp(e.target.value)}
          style={{ background: "#fdf6f8", color: "#1f171b", border: "1px solid #efd0dc", borderRadius: "12px", padding: "0 8px", fontSize: "0.78rem", fontWeight: 700 }}
        >
          <option value="Generale">Generale</option>
          {Array.from({ length: selected.episodes }, (_, i) => `Ep. ${i + 1}`).map((ep) => (
            <option key={ep} value={ep}>{ep}</option>
          ))}
        </select>
      </div>

      <div style={{ display: "flex", gap: "6px", marginBottom: "10px" }}>
        <input
          className="sk-area"
          style={{ marginBottom: 0, padding: "8px 12px", fontSize: "0.82rem" }}
          aria-label="Scrivi un commento"
          disabled={sendingChat}
          placeholder="Scrivi un commento…"
          value={chatText}
          onChange={(e) => setChatText(e.target.value)}
        />
        <button
          aria-pressed={chatSpoiler}
          disabled={sendingChat}
          onClick={() => setChatSpoiler(!chatSpoiler)}
          className={`sk-pill ${chatSpoiler ? "active" : ""}`}
          style={{ padding: "0 10px" }}
        >
          {chatSpoiler ? "Spoiler ON" : "Spoiler"}
        </button>
        <button className="sk-add-pill" disabled={sendingChat || !chatText.trim()} onClick={sendChat}>{sendingChat ? "Invio…" : "Invia"}</button>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "8px", maxHeight: "180px", overflowY: "auto" }}>
        {chatMsgs.every((message: any) => preferences.hidden.includes(message.uid || "")) ? (
          <p className="sk-muted" style={{ fontSize: "0.78rem" }}>
            Nessun commento ancora. Scrivi il primo.
          </p>
        ) : chatMsgs.filter((message: any) => !preferences.hidden.includes(message.uid || "")).map((m: any) => {
          const episode = Number(/^Ep\. (\d+)$/.exec(m.ep)?.[1]);
          const episodeComment = Number.isSafeInteger(episode) && episode > 0;
          const ahead = episodeComment && !watchedEpisodes(getP(selected.id)).includes(episode);
          const isHidden = m.uid !== user.uid && (m.spoiler || ahead || (strictSpoilers && episodeComment)) && !revealedIds.includes(m.id);
          const isMine = m.uid === user.uid;
          const msgAv = m.avatar || "";

          return (
            <div
              key={m.id}
              className="sk-card"
              style={{ padding: "9px 11px", marginBottom: 0, cursor: isHidden ? "pointer" : "default" }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.72rem", color: "#8c1d40", marginBottom: "4px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  {msgAv.startsWith("data:") && (
                    <img src={msgAv} alt="" style={{ width: "20px", height: "20px", borderRadius: "50%", objectFit: "cover" }} />
                  )}
                  <strong>{m.user} · {m.ep}</strong>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span style={{ color: "#7a5c68" }}>{m.time}</span>

                  {isMine && (
                    <>
                      <button
                        onClick={async (e) => {
                          e.stopPropagation();
                          const ed = window.prompt("Modifica commento:", m.text)?.trim();
                          if (!ed || m.uid !== user.uid) return;

                          try {
                            const response = await dbFetch(
                              "/chats/" + selected.id + "/" + m.id + ".json",
                              {
                                method: "PATCH",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ text: ed })
                              }
                            );
                            if (!response.ok) throw new Error();
                            loadChat(selected.id);
                          } catch {
                            alert("Non è stato possibile modificare il commento.");
                          }
                        }}
                        style={{ background: "none", border: "none", color: "#e63973", cursor: "pointer", fontSize: "0.7rem" }}
                      >
                        Modifica
                      </button>

                      <button
                        onClick={async (e) => {
                          e.stopPropagation();
                          if (m.uid !== user.uid) return;
                          if (!await confirmAction("Vuoi eliminare questo commento?")) return;

                          try {
                            const response = await dbFetch(
                              "/chats/" + selected.id + "/" + m.id + ".json",
                              { method: "DELETE" }
                            );
                            if (!response.ok) throw new Error();
                            loadChat(selected.id);
                          } catch {
                            alert("Non è stato possibile eliminare il commento.");
                          }
                        }}
                        style={{ background: "none", border: "none", color: "#dc2626", cursor: "pointer", fontSize: "0.7rem" }}
                      >
                        Elimina
                      </button>
                    </>
                  )}

                  {!isMine && m.uid && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        openCommunityReport({ uid: m.uid, id: m.id, text: m.text, kind: "drama-comment", dramaId: selected.id });
                      }}
                      style={{ background: "none", border: "none", color: "#b45309", cursor: "pointer", fontSize: "0.7rem" }}
                    >
                      Segnala
                    </button>
                  )}
                </div>
              </div>

              {isHidden ? (
                <button type="button" className="sk-add-pill"
                  onClick={() => setRevealedIds((current: any) => [...current, m.id])}>
                  Mostra commento con possibili spoiler ({m.ep})
                </button>
              ) : (
                <p style={{ fontSize: "0.82rem", lineHeight: 1.4, color: "#1f171b" }}>
                  {m.text}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </>
  )}
</div>
            
            </section>
            <dialog className="sk-drama-list-dialog" ref={dramaListsDialog} aria-labelledby="sk-drama-list-heading">
              <div className="sk-drama-list-heading">
              <h3 id="sk-drama-list-heading" className="sk-drama-section-title">Le tue liste</h3>
                <form method="dialog"><button className="sk-pill">Chiudi</button></form>
              </div>
              <button type="button" className="sk-add-pill" aria-pressed={getP(selected.id).watchlist}
                onClick={() => toggleDramaWatchlist(selected)}>
                {getP(selected.id).watchlist ? "Togli da Da iniziare" : "Salva in Da iniziare"}
              </button>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }} role="group" aria-label="Stati di visione">
                <button type="button" className="sk-add-pill" onClick={() => { saveDrama(selected); setP(selected.id, { watched: Math.max(1, getP(selected.id).watched), watchedList: getP(selected.id).watchedList?.length ? getP(selected.id).watchedList : [1], watchlist: false, paused: false, abandoned: false }); }}>In visione</button>
                <button type="button" className="sk-add-pill" onClick={() => { saveDrama(selected); const all = Array.from({ length: selected.episodes }, (_, i) => i + 1); setP(selected.id, { watched: all.length, watchedList: all, watchlist: false, paused: false, abandoned: false }); }}>Completati</button>
                <button type="button" className="sk-add-pill" onClick={() => { saveDrama(selected); setP(selected.id, { paused: true, abandoned: false }); }}>In pausa</button>
                <button type="button" className="sk-add-pill" onClick={() => { saveDrama(selected); setP(selected.id, { abandoned: true, paused: false }); }}>Abbandonati</button>
              </div>
              <details className="sk-drama-folder-picker" key={selected.id}>
                <summary>Aggiungi a una lista</summary>
                <div className="sk-drama-folder-options">
                  {folders.filter((folder: any) => !myDramas.some((drama: any) => drama.id === selected.id) ||
                    !(getP(selected.id).folders || []).includes(folder)).map((folder: any) => (
                    <button type="button" key={folder} onClick={(event) => {
                      const picker = event.currentTarget.closest("details");
                      addDramaToFolder(selected, folder);
                      if (picker) {
                        picker.open = false;
                        picker.querySelector("summary")?.focus({ preventScroll: true });
                      }
                    }}><SakuraIcon name="lists" />{folder}</button>
                  ))}
                  <p className="sk-drama-folder-empty">{folders.length ? "Il titolo è già in tutte le tue liste." : "Crea una lista da Le mie liste."}</p>
                </div>
              </details>
              <div className="sk-drama-actions">
                <button type="button" className="sk-drama-link" aria-pressed={getP(selected.id).paused}
                  onClick={() => {
                    if (!getP(selected.id).paused) saveDrama(selected);
                    setP(selected.id, (progress: any) => ({ paused: !progress.paused, abandoned: false }));
                  }}>
                  {getP(selected.id).paused ? "Riprendi visione" : "Metti in pausa"}
                </button>
                <button type="button" className="sk-drama-link" aria-pressed={!!getP(selected.id).abandoned}
                  onClick={() => {
                    saveDrama(selected);
                    setP(selected.id, (progress: any) => ({ abandoned: !progress.abandoned, paused: false }));
                  }}>
                  {getP(selected.id).abandoned ? "Togli da Abbandonati" : "Sposta in Abbandonati"}
                </button>
                {myDramas.some((drama: any) => drama.id === selected.id) && (
                  <button type="button" className="sk-drama-link" onClick={async () => {
                    dramaListsDialog.current?.close();
                    if (!await confirmAction(`Rimuovere «${selected.title}» dalla raccolta? Il titolo non apparirà più nelle liste o nelle statistiche finché non lo aggiungi di nuovo.`)) return;
                    setMyDramas((current: any) => current.filter((drama: any) => drama.id !== selected.id));
                    setP(selected.id, { watchlist: false });
                  }}>Rimuovi dalla raccolta</button>
                )}
              </div>

              {(getP(selected.id).folders || []).length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                  {(getP(selected.id).folders || []).map((f: any) => (
                    <span
                      key={f}
                      onClick={() => toggleFolder(selected.id, f)}
                      style={{ background: "#fce8ef", color: "#8c1d40", border: "1px solid #f0cbd8", padding: "4px 10px", borderRadius: "99px", fontSize: "0.72rem", fontWeight: 800, cursor: "pointer" }}
                    >
                      📁 {f} ✕
                    </span>
                  ))}
                </div>
              )}
            </dialog>
          </div>
        </DramaSheet>
      )}
    </>
  );
}
