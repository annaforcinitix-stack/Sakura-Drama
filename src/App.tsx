import { DramaReview } from "./DramaReview";
import { CommunityReport } from "./CommunityReport";
import { SeasonEpisodes } from "./SeasonEpisodes";
import { CollectionBackup } from "./CollectionBackup";
import { useState, useEffect, useMemo, useRef } from "react";
import "./App.css";
import "./SakuraPhase4.css";
import { DramaSheet } from "./DramaSheet";
import { DramaCatalog } from "./DramaCatalog";
import { actorRoleLabel, createCatalogApi, localDateString, platforms } from "./catalogData";
import type { TmdbTvItem } from "./catalogData";
import { SakuraIntro } from "./SakuraIntro";
import { SakuraNews } from "./SakuraNews";
import { SakuraOst } from "./SakuraOst";
import { SakuraFlower, SakuraHome, SakuraIcon, SakuraMasthead } from "./SakuraHome";
import { MOOD_TAGS, providerModes } from "./appTypes";
import { useAppPreferences } from "./appPreferences";
import { useInstallApp } from "./useInstallApp";
import { createDbFetch } from "./firebaseClient";
import { useProfileState } from "./useProfileState";
import { useAuthForm } from "./useAuthForm";
import { useListsTracker } from "./useListsTracker";
import { useProfileSync } from "./useProfileSync";
import { useCommunityState } from "./useCommunityState";
import { useCommunityActions } from "./useCommunityActions";
import { useAccountActions } from "./useAccountActions";
import { useHomeCalendarData } from "./useHomeCalendarData";
import { useDramaActorDetail } from "./useDramaActorDetail";
import { useCollectionTools } from "./useCollectionTools";
import { useAppNavigation } from "./useAppNavigation";
import { usePersonalDerivedData } from "./usePersonalDerivedData";
import { RemindersPanel } from "./RemindersPanel";
import { WatchPanel } from "./WatchPanel";
import { ProfilePanel } from "./ProfilePanel";
import { ListsPanel } from "./ListsPanel";
import { CalendarPanel } from "./CalendarPanel";
import { CommunityPanel } from "./CommunityPanel";
import type { Drama, UserAcc } from "./appTypes";

const TMDB_KEY = "aa42ad4e52389dea86cb075582175d0d";
const FB_KEY = "AIzaSyAHtuJf_D12AycygcMEcoQcKvpYF89nPFA";
const getTmdb = () => "https://" + ["api", "themoviedb", "org"].join(".") + "/3";
const getImg = (path: string, size = "w342") => (path ? "https://" + ["image", "tmdb", "org"].join(".") + "/t/p/" + size + path : "");
const catalogApi = createCatalogApi(getTmdb(), TMDB_KEY, getImg);
const getChatDb = () => "https://" + ["sakura-drama-chat-default-rtdb", "firebaseio", "com"].join(".");
const getAuthApi = () => "https://" + ["identitytoolkit", "googleapis", "com"].join(".") + "/v1";


const mapTmdb = (items: TmdbTvItem[]) => items.map(catalogApi.mapDrama);

function App() {
  const [nav, setNav] = useState<"Home" | "Discover" | "Reminders" | "News" | "Ost" | "Watch" | "Lists" | "Calendar" | "Community" | "Profile">("Home");
  const catalogSearchInput = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const confirmation = useRef<HTMLDialogElement>(null);
  const resolveConfirmation = useRef<((accepted: boolean) => void) | null>(null);
  const [confirmationMessage, setConfirmationMessage] = useState("");

  function confirmAction(message: string): Promise<boolean> {
    const dialog = confirmation.current;
    if (!dialog || dialog.open || resolveConfirmation.current) return Promise.resolve(false);
    setConfirmationMessage(message);
    dialog.returnValue = "";
    dialog.showModal();
    return new Promise((resolve) => { resolveConfirmation.current = resolve; });
  }

  const [showSettings, setShowSettings] = useState(false);
  const {
    reading, setReading,
    automaticReviewTranslation, setAutomaticReviewTranslation,
    titleLanguage, setTitleLanguage,
    theme, setTheme,
  } = useAppPreferences();
  const [showImport, setShowImport] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [bulkText, setBulkText] = useState("");

  const [user, setUser] = useState<UserAcc | null>(() => JSON.parse(localStorage.getItem("sakura_user_acc") || "null"));
  const {
    trending, trailers, latest, upcoming, onAirShows, scheduleStatus,
    selectedCalDay, setSelectedCalDay,
    calendarFollowedOnly, setCalendarFollowedOnly,
    homeLoading,
  } = useHomeCalendarData({ userUid: user?.uid, nav, apiKey: TMDB_KEY, tmdbUrl: getTmdb(), mapTmdb });
  const platformPreferenceKey = `sakura:preferred-platforms:${user?.uid || "guest"}`;
  const [platformPreference, setPlatformPreference] = useState<{ key: string; ids: string[] }>();
  const preferredPlatforms = useMemo(() => {
    if (platformPreference?.key === platformPreferenceKey) return platformPreference.ids;
    try {
      const stored: unknown = JSON.parse(localStorage.getItem(platformPreferenceKey) || "[]");
      return Array.isArray(stored) ? platforms.map(({ value }) => value).filter((value) => stored.includes(value)) : [];
    } catch { return []; }
  }, [platformPreference, platformPreferenceKey]);

  function togglePreferredPlatform(id: string) {
    const ids = preferredPlatforms.includes(id) ? preferredPlatforms.filter((value) => value !== id) : [...preferredPlatforms, id];
    setPlatformPreference({ key: platformPreferenceKey, ids });
    try { localStorage.setItem(platformPreferenceKey, JSON.stringify(ids)); } catch {}
  }
  const dbFetch = createDbFetch({ user, setUser, apiKey: FB_KEY, databaseUrl: getChatDb() });
  const {
    avatar, setAvatar,
    cover, setCover,
    coverPos, setCoverPos,
    myStory, setMyStory,
    followingUids, setFollowingUids,
    secretFolders, setSecretFolders,
    isPrivateProfile, setIsPrivateProfile,
  } = useProfileState();
  const auth = useAuthForm();
  const {
    authMode, setAuthMode,
    authEmail, setAuthEmail,
    authPass, setAuthPass,
    showPass, setShowPass,
    authNick, setAuthNick,
    authMsg, setAuthMsg,
  } = auth;

  const spoilerPreferenceKey = `sakura:spoiler-protection:${user?.uid || "guest"}`;
  const [spoilerPreference, setSpoilerPreference] = useState<{ key: string; strict: boolean }>();
  const strictSpoilers = spoilerPreference?.key === spoilerPreferenceKey ? spoilerPreference.strict :
    localStorage.getItem(spoilerPreferenceKey) === "strict";

  const {
    listStyle, setListStyle,
    folders, setFolders,
    activeFolder, setActiveFolder,
    listSearch, setListSearch,
    newFolder, setNewFolder,
    editLists, setEditLists,
    myDramas, setMyDramas,
    watchedFilms, setWatchedFilms,
    tracker, setTracker,
    listRemoval, selectedListTitles, setSelectedListTitles,
    toggleSecretFolder, getP, setP, saveDrama, addDramaToFolder,
    watchedEpisodes, updateEpisode, toggleEpisode, markUpToEpisode, addEp,
    toggleFolder, addFolder, createFolder, toggleSeasonReminders,
    mergeFolders, renameFolder, emptyPersonalLists, undoListRemoval, deleteFolder,
    inFolder,
  } = useListsTracker({ userUid: user?.uid, secretFolders, setSecretFolders, confirmAction });
  const {
    isDeletingAccount,
    profileSyncInFlight,
    profileReady,
    lastProfileSync,
    profileSyncState,
    setProfileSyncRetry,
    online,
  } = useProfileSync({
    user, dbFetch,
    avatar, setAvatar, cover, setCover, myStory, setMyStory,
    followingUids, setFollowingUids, secretFolders, setSecretFolders,
    isPrivateProfile, setIsPrivateProfile,
    listStyle, setListStyle, folders, setFolders,
    myDramas, setMyDramas, watchedFilms, setWatchedFilms,
    tracker, setTracker,
  });
  const community = useCommunityState(user?.uid);
  const {
    showStoryCreator, setShowStoryCreator, storyDramaId, setStoryDramaId,
    storyCaption, setStoryCaption, storyCustomImg, setStoryCustomImg,
    viewingStory, setViewingStory,
    chatMsgs, chatText, setChatText,
    sendingChat,
    chatEp, setChatEp, chatSpoiler, setChatSpoiler, revealedIds, setRevealedIds,
    communityView, setCommunityView, fanQuery, setFanQuery,
    clubFilter, setClubFilter, savedFeed, setSavedFeed,
    reportTarget, setReportTarget, postMenu, setPostMenu,
    communityNotice, setCommunityNotice, preferenceUid, preferences,
    setCommunityPreferences, setReadReplies,
    setCommunityReplyTarget, replyReadKey, replyReadIds,
    communityFetch, sharedPost, toggleCommunityPreference,
    openCommunityComments, setOpenCommunityComments, communityHeader,
    communityUsers, setCommunityUsers, communityPosts, setCommunityPosts,
    communityFeedStatus,
    communityPostText, setCommunityPostText, composerOpen, setComposerOpen,
    clubDraft, setClubDraft, pollDraft, setPollDraft,
    reviewDraft, setReviewDraft, postDramaId, setPostDramaId, postInput,
    communityPostImage, setCommunityPostImage,
    communityPostLoading,
    communityPostSpoiler, setCommunityPostSpoiler,
    communityPostSpoilerEpisode, setCommunityPostSpoilerEpisode,
    revealedCommunityPostIds, setRevealedCommunityPostIds,
    communityCommentDrafts, setCommunityCommentDrafts,
    viewingProfile, setViewingProfile, myFollowers,
    followBoxTab, setFollowBoxTab,
    activePrivateConversation,
    privateInboxLoading,
    privateMessages, privateMessageText, setPrivateMessageText,
    privateChatLoading, privateChatTarget,
  } = community;
  const {
    detailArtwork, selected, setSelected, dramaSection, dramaListsDialog,
    showDramaSection, selectedDramaTags, displayedDramaTitle,
    selectedActor, setSelectedActor, actorWorkFilter, setActorWorkFilter,
    lastActor, setLastActor,
    enrichDrama, openActor, openDrama, toggleDramaWatchlist,
  } = useDramaActorDetail({
    titleLanguage, apiKey: TMDB_KEY, tmdbUrl: getTmdb(), getImg, mapTmdb, catalogApi, community,
    setMyDramas, getP, saveDrama, setP,
  });
  const shareablePostDramas = nav === "Community" ? myDramas.filter(({ id }) => {
    const assigned = getP(id).folders || [];
    return !assigned.length || assigned.some((folder) => !secretFolders.includes(folder));
  }) : [];
  const {
    openPrivateChat, closePrivateChat, removePrivateChat, loadPrivateInbox, sendPrivateMessage,
    loadCommunity, loadCommunityPosts, handleCommunityPostImage, publishCommunityPost,
    shareCommunityPost, toggleCommunityLike, addCommunityComment, deleteCommunityPost,
    reactToStory, toggleFollowUser, loadChat, sendChat,
    openCommunityReport, sendCommunityReport, openStoryCreator,
    visibleInbox, visiblePosts, visibleFans, hasOwnStory, showCommunityView,
  } = useCommunityActions({
    user, dbFetch, avatar, followingUids, setFollowingUids, confirmAction,
    nav, selected, myDramas, myStory, shareablePostDramas, community,
  });
  const {
    handleAvatarUpload, handleStoryPhotoUpload, handleCoverUpload,
    handleResetPassword, handleAuth, logoutUser, deleteAccount,
  } = useAccountActions({
    user, setUser, dbFetch, apiKey: FB_KEY, authApiUrl: getAuthApi(), databaseUrl: getChatDb(),
    auth, community, avatar, setAvatar, setCover, setCoverPos, setMyStory,
    setFollowingUids, setSecretFolders, setIsPrivateProfile,
    setListStyle, setFolders, setMyDramas, setWatchedFilms, setTracker,
    confirmAction, isDeletingAccount, profileSyncInFlight,
  });
  useEffect(() => {
    if (user?.uid && sharedPost.current) setNav("Community");
  }, [user?.uid]);

  useEffect(() => {
    if (nav !== "Community" || communityView !== "feed" || savedFeed || clubFilter || communityFeedStatus !== "ready" || !sharedPost.current) return;
    const post = document.getElementById(`community-post-${sharedPost.current}`);
    sharedPost.current = null;
    if (post) post.scrollIntoView({ block: "start" });
    else setCommunityNotice("Il post condiviso non è disponibile.");
  }, [communityFeedStatus, nav, communityView, savedFeed, clubFilter, openCommunityComments]);


  const {
    appleMobile,
    canInstallApp,
    dismissInstallCard, setDismissInstallCard,
    installApp,
    returningVisitor,
    showInstallHelp, setShowInstallHelp,
  } = useInstallApp(nav, user?.uid);
   const { navigate, openCatalogSearch } = useAppNavigation({
    nav, setNav, catalogSearchInput, showCommunityView, activePrivateConversation,
    selected, selectedActor, viewingStory, showStoryCreator, viewingProfile,
    showSettings, showImport, showPrivacy, showInstallHelp, communityView,
    confirmation, setShowInstallHelp, closePrivateChat, setViewingStory,
    setShowStoryCreator, setSelected, lastActor, setSelectedActor, setLastActor,
    setViewingProfile, setShowSettings, setShowImport, setShowPrivacy,
    activeFolder, setActiveFolder, user, loadCommunity, setCommunityReplyTarget,
    loadCommunityPosts, setCommunityUsers, setCommunityPosts, communityFetch,
  });
  const [introMusicEnabled, setIntroMusicEnabled] = useState(() => localStorage.getItem("sakura_intro_music") !== "off");
  const introAudioRef = useRef<HTMLAudioElement | null>(null);

  const playIntroSound = () => {
    if (!introMusicEnabled) return;
    try {
      if (!introAudioRef.current) {
        introAudioRef.current = new Audio("/intro.mp3");
        introAudioRef.current.volume = 0.85;
      }
      introAudioRef.current.play().catch(() => {});
    } catch {}
  };

  useEffect(() => {
    localStorage.setItem("sakura_intro_music", introMusicEnabled ? "on" : "off");
    if (!introMusicEnabled) {
      if (introAudioRef.current) {
        introAudioRef.current.pause();
        introAudioRef.current.currentTime = 0;
      }
      return;
    }
    let played = false;
    const tryPlay = () => {
      if (played || !introMusicEnabled) return;
      try {
        if (!introAudioRef.current) {
          introAudioRef.current = new Audio("/intro.mp3");
          introAudioRef.current.volume = 0.85;
        }
        const p = introAudioRef.current.play();
        if (p !== undefined) {
          p.then(() => {
            played = true;
            window.removeEventListener("pointerdown", tryPlay);
          }).catch(() => {});
        }
      } catch {}
    };
    tryPlay();
    window.addEventListener("pointerdown", tryPlay, { passive: true });
    return () => window.removeEventListener("pointerdown", tryPlay);
  }, [introMusicEnabled]);
  
  
  



  const { handleBulkImport, restoreCollection, shareApp, shareFolderList } = useCollectionTools({
    apiKey: TMDB_KEY, tmdbUrl: getTmdb(), mapTmdb, enrichDrama, bulkText, setBulkText,
    setLoading, setShowImport, myDramas, setMyDramas, setActiveFolder, navigate, profileReady,
    setTracker, setFolders, setSecretFolders, setListStyle, setWatchedFilms,
  });
  const {
    personal, continueWatching, toStart, totEp, viewingHistory, doneCount,
    completedRewatches, filmCount, actorUpcoming, filteredActorWorks,
    folderDramas, pickRandomDrama, calDays, activeCalObj, dayShows, subscriptions, actorWorks,
    reminderInbox, communityReplies, unreadReplies, openCommunityReply, openReminders,
  } = usePersonalDerivedData({
    user, nav, catalogApi, myDramas, getP, watchedEpisodes, watchedFilms,
    selectedActor, actorWorkFilter, activeFolder, listSearch, inFolder, openDrama,
    selectedCalDay, calendarFollowedOnly, onAirShows, upcoming, profileReady,
    folders, listStyle, communityPosts, communityFeedStatus, preferences,
    replyReadIds, loadCommunityPosts, preferenceUid, setReadReplies, replyReadKey,
    sharedPost, setSavedFeed, setClubFilter, setCommunityView,
    setOpenCommunityComments, navigate,
  });
  if (!user) {
    return (
      <main className="sk-app" style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px"
      }}>
        <div className="sk-card" style={{
          width: "100%",
          maxWidth: "420px",
          padding: "24px",
          borderRadius: "22px",
          textAlign: "center"
        }}>
          <img
            src="/sakura-su-192.png"
            alt="Sakura Universe"
            style={{
              width: "76px",
              height: "76px",
              objectFit: "cover",
              borderRadius: "18px",
              marginBottom: "12px"
            }}
          />
          <h1>SAKURA UNIVERSE</h1>
          <p className="sk-muted">
            Uno spazio riservato alla community Sakura.
            Registrati o accedi per continuare.
          </p>

          <div style={{
            display: "flex",
            gap: "8px",
            margin: "20px 0 12px"
          }}>
            <button
              className={`sk-pill ${authMode === "signup" ? "active" : ""}`}
              style={{ flex: 1 }}
              onClick={() => {
                setAuthMode("signup");
                setAuthMsg("");
              }}
            >
              Registrati
            </button>
            <button
              className={`sk-pill ${authMode === "login" ? "active" : ""}`}
              style={{ flex: 1 }}
              onClick={() => {
                setAuthMode("login");
                setAuthMsg("");
              }}
            >
              Accedi
            </button>
          </div>

          {authMode === "signup" && (
            <input
              className="sk-area"
              placeholder="Nickname..."
              value={authNick}
              onChange={(e) => setAuthNick(e.target.value)}
            />
          )}

          <input
            className="sk-area"
            type="email"
            placeholder="Email..."
            value={authEmail}
            onChange={(e) => setAuthEmail(e.target.value)}
          />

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
            onClick={() => setShowPass((v) => !v)}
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
          

          {authMsg && (
            <p className="sk-muted" style={{ color: "#e63973" }}>
              {authMsg}
            </p>
          )}

          <button className="sk-btn-main" onClick={handleAuth}>
            {authMode === "signup" ? "Crea Account" : "Accedi ora"}
          </button>

          <button
            onClick={handleResetPassword}
            style={{
              width: "100%",
              background: "none",
              border: "none",
              color: "#e63973",
              fontSize: "0.78rem",
              fontWeight: 700,
              marginTop: "12px",
              cursor: "pointer"
            }}
          >
            Password dimenticata? Recupera via email
          </button>
        </div>
      </main>
    );
  }
  
  return (
    <main className={nav === "Home" ? "sk-app sk-home-app" : "sk-app sk-catalog-app"}>
      <SakuraIntro musicEnabled={introMusicEnabled} onPlayMusic={playIntroSound}
        onToggleMusic={() => setIntroMusicEnabled((enabled) => !enabled)} />

      <SakuraMasthead home={nav === "Home"} onSearch={openCatalogSearch}
        onReminders={openReminders} unreadReminders={(personal.reminders.seasons ? reminderInbox.unread : 0) + personal.unread + unreadReplies.length} />

      {nav === "Home" && (
        <SakuraHome dramas={trending} loading={homeLoading} onCatalog={() => navigate("Discover")}
          progress={continueWatching} saved={toStart}
          actorWorks={personal.actorWorks.filter(({ drama }) => drama.firstAir && drama.firstAir <= localDateString(new Date()))}
          excludedIds={new Set(myDramas.filter((drama) => {
            const progress = getP(drama.id);
            return progress.abandoned || progress.paused || progress.watched > 0;
          }).map(({ id }) => id))}
          loadEditorial={catalogApi.editorialDrama} loadMood={catalogApi.moodDramas} loadProviders={catalogApi.italianProviders}
          onSave={(drama) => { saveDrama(drama); setP(drama.id, { watchlist: true }); }}
          onMark={(drama, episode) => updateEpisode(drama, episode, true)}
          onWatch={() => navigate("Watch")} onOpenDrama={openDrama} />
      )}

      {nav === "Home" && returningVisitor && canInstallApp && !dismissInstallCard && (
        <aside className="sk-card sk-home-install" aria-label="Installa Sakura Universe">
          <button type="button" className="sk-sec-link" onClick={() => void installApp()}>Installa app</button>
          <button type="button" className="sk-sec-link" aria-label="Nascondi invito all’installazione"
            onClick={() => setDismissInstallCard(true)}>×</button>
        </aside>
      )}

      {nav === "Ost" && <SakuraOst key={`ost:${user.uid}`} userId={user.uid} loadPoster={catalogApi.dramaPoster} />}

      {nav === "Reminders" && (
        <RemindersPanel personal={personal} reminderInbox={reminderInbox} subscriptions={subscriptions}
          myDramas={myDramas} openDrama={openDrama} openActor={openActor}
          communityFeedStatus={communityFeedStatus} communityReplies={communityReplies}
          userUid={user.uid} replyReadIds={replyReadIds}
          openCommunityReply={openCommunityReply} navigate={navigate} />
      )}

      <DramaCatalog key={`catalog:${user.uid}`} viewerId={user.uid} preferredPlatforms={preferredPlatforms} titleLanguage={titleLanguage} active={nav === "Discover"} featuredDramas={trending} followedActors={personal.followedActors} api={catalogApi} searchInput={catalogSearchInput} imageUrl={getImg}
        onOpenDrama={openDrama} onOpenActor={openActor} watchedFilms={watchedFilms} canTrackFilms={profileReady}
        isSaved={(id) => getP(id).watchlist} onToggleSave={toggleDramaWatchlist}
        isCompleted={(drama) => {
          const episodeCount = myDramas.find(({ id }) => id === drama.id)?.episodes;
          return !!episodeCount && getP(drama.id).watched >= episodeCount;
        }}
        onToggleFilm={(film) => setWatchedFilms((current) => {
          const updated = { ...current };
          if (Object.hasOwn(updated, film.id)) delete updated[film.id];
          else updated[film.id] = film.title;
          return updated;
        })} />

      {nav === "News" && (
        <>
        <SakuraNews loadNews={catalogApi.newsPage} loadPlatforms={catalogApi.newsPlatforms} latest={latest} upcoming={upcoming} airing={onAirShows} trailers={trailers}
          onOpenDrama={openDrama} onOpenCalendar={() => navigate("Calendar")} onOpenCatalog={() => navigate("Discover")}
          isSaved={(id) => getP(id).watchlist} isFollowed={personal.followsEpisode}
          onSave={(drama) => { saveDrama(drama); setP(drama.id, { watchlist: true }); }}
          onFollow={(drama) => { saveDrama(drama); personal.toggleEpisode(drama.id); }} />
        {personal.actorReleases.length > 0 && <section className="sk-card sk-personal-panel" aria-labelledby="sk-actor-releases">
          <h2 id="sk-actor-releases">In arrivo con gli attori che segui</h2>
          <ul className="sk-personal-events">
            {personal.actorReleases.slice(0, 5).map(({ drama, actor }) => <li key={drama.id}>
              <button type="button" className="sk-sec-link" onClick={() => void openDrama(drama)}>{drama.title}</button>
              <span>Con {actor}</span>
              <time dateTime={drama.firstAir}>{drama.firstAir?.split("-").reverse().join("/")}</time>
            </li>)}
          </ul>
        </section>}
        </>
      )}
      {nav === "Watch" && (
        <WatchPanel continueWatching={continueWatching} toStart={toStart}
          openDrama={openDrama} updateEpisode={updateEpisode} navigate={navigate} />
      )}
      {nav === "Profile" && (
        <ProfilePanel cover={cover} coverPos={coverPos} setCoverPos={setCoverPos}
          handleCoverUpload={handleCoverUpload} avatar={avatar} userNick={user.nick}
          handleAvatarUpload={handleAvatarUpload} isPrivateProfile={isPrivateProfile}
          setIsPrivateProfile={setIsPrivateProfile} totEp={totEp} doneCount={doneCount}
          filmCount={filmCount} folders={folders} completedRewatches={completedRewatches}
          setActiveFolder={setActiveFolder} navigate={navigate} setShowSettings={setShowSettings}
          catalogApi={catalogApi} viewingHistory={viewingHistory} />
      )}

      {nav === "Lists" && (
        <ListsPanel listRemoval={listRemoval} userUid={user.uid} undoListRemoval={undoListRemoval}
          activeFolder={activeFolder} folders={folders} myDramas={myDramas} inFolder={inFolder}
          secretFolders={secretFolders} listStyle={listStyle} setListStyle={setListStyle}
          setActiveFolder={setActiveFolder} setListSearch={setListSearch} setEditLists={setEditLists}
          navigate={navigate} addFolder={addFolder} renameFolder={renameFolder} deleteFolder={deleteFolder}
          mergeFolders={mergeFolders} emptyPersonalLists={emptyPersonalLists}
          toggleSeasonReminders={toggleSeasonReminders} folderDramas={folderDramas}
          pickRandomDrama={pickRandomDrama} shareFolderList={shareFolderList} editLists={editLists}
          listSearch={listSearch} newFolder={newFolder} setNewFolder={setNewFolder}
          createFolder={createFolder} toggleSecretFolder={toggleSecretFolder} getP={getP}
          toggleFolder={toggleFolder} selectedListTitles={selectedListTitles}
          setSelectedListTitles={setSelectedListTitles} openDrama={openDrama} />
      )}
      {nav === "Calendar" && (
        <CalendarPanel activeCalObj={activeCalObj} setSelectedCalDay={setSelectedCalDay}
          calendarFollowedOnly={calendarFollowedOnly} setCalendarFollowedOnly={setCalendarFollowedOnly}
          calDays={calDays} selectedCalDay={selectedCalDay} dayShows={dayShows}
          scheduleStatus={scheduleStatus} openDrama={openDrama} upcoming={upcoming} />
      )}
      {nav === "Community" && (
        <CommunityPanel addCommunityComment={addCommunityComment} avatar={avatar} clubDraft={clubDraft} clubFilter={clubFilter} communityCommentDrafts={communityCommentDrafts} communityFeedStatus={communityFeedStatus} communityHeader={communityHeader} communityNotice={communityNotice} communityPostImage={communityPostImage} communityPostLoading={communityPostLoading} communityPostSpoiler={communityPostSpoiler} communityPostSpoilerEpisode={communityPostSpoilerEpisode} communityPostText={communityPostText} communityPosts={communityPosts} communityUsers={communityUsers} communityView={communityView} composerOpen={composerOpen} confirmAction={confirmAction} dbFetch={dbFetch} deleteCommunityPost={deleteCommunityPost} fanQuery={fanQuery} followBoxTab={followBoxTab} followingUids={followingUids} getP={getP} handleCommunityPostImage={handleCommunityPostImage} handleStoryPhotoUpload={handleStoryPhotoUpload} hasOwnStory={hasOwnStory} loadCommunity={loadCommunity} loadCommunityPosts={loadCommunityPosts} loadPrivateInbox={loadPrivateInbox} myDramas={myDramas} myFollowers={myFollowers} myStory={myStory} openCommunityComments={openCommunityComments} openCommunityReport={openCommunityReport} openPrivateChat={openPrivateChat} openStoryCreator={openStoryCreator} pollDraft={pollDraft} postDramaId={postDramaId} postInput={postInput} postMenu={postMenu} preferenceUid={preferenceUid} preferences={preferences} privateInboxLoading={privateInboxLoading} publishCommunityPost={publishCommunityPost} removePrivateChat={removePrivateChat} revealedCommunityPostIds={revealedCommunityPostIds} reviewDraft={reviewDraft} savedFeed={savedFeed} setClubDraft={setClubDraft} setClubFilter={setClubFilter} setCommunityCommentDrafts={setCommunityCommentDrafts} setCommunityNotice={setCommunityNotice} setCommunityPostImage={setCommunityPostImage} setCommunityPostSpoiler={setCommunityPostSpoiler} setCommunityPostSpoilerEpisode={setCommunityPostSpoilerEpisode} setCommunityPostText={setCommunityPostText} setCommunityPosts={setCommunityPosts} setCommunityPreferences={setCommunityPreferences} setCommunityReplyTarget={setCommunityReplyTarget} setComposerOpen={setComposerOpen} setFanQuery={setFanQuery} setFollowBoxTab={setFollowBoxTab} setMyStory={setMyStory} setOpenCommunityComments={setOpenCommunityComments} setPollDraft={setPollDraft} setPostDramaId={setPostDramaId} setPostMenu={setPostMenu} setRevealedCommunityPostIds={setRevealedCommunityPostIds} setReviewDraft={setReviewDraft} setSavedFeed={setSavedFeed} setShowStoryCreator={setShowStoryCreator} setStoryCaption={setStoryCaption} setStoryCustomImg={setStoryCustomImg} setStoryDramaId={setStoryDramaId} setViewingProfile={setViewingProfile} setViewingStory={setViewingStory} shareApp={shareApp} shareCommunityPost={shareCommunityPost} shareablePostDramas={shareablePostDramas} showCommunityView={showCommunityView} showStoryCreator={showStoryCreator} storyCaption={storyCaption} storyCustomImg={storyCustomImg} storyDramaId={storyDramaId} toggleCommunityLike={toggleCommunityLike} toggleCommunityPreference={toggleCommunityPreference} toggleFollowUser={toggleFollowUser} visibleFans={visibleFans} visibleInbox={visibleInbox} visiblePosts={visiblePosts} user={user} />
      )}
      {viewingStory && (
        <div className="sk-overlay" style={{ zIndex: 10030, background: "rgba(18, 10, 14, 0.94)" }}>
          <div className="sk-modal" style={{ background: "transparent", border: "none", color: "#ffffff", display: "flex", flexDirection: "column", justifyContent: "space-between", height: "100%" }}>
            <div>
              <div style={{ height: "4px", background: "rgba(255,255,255,0.25)", borderRadius: "99px", overflow: "hidden", marginBottom: "14px" }}>
                <div style={{ height: "100%", width: "100%", background: "#ff6b9d" }} />
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  {viewingStory.avatar && viewingStory.avatar.startsWith("data:") ? (
                    <img src={viewingStory.avatar} alt="" style={{ width: "38px", height: "38px", borderRadius: "50%", objectFit: "cover", border: "2px solid #ff6b9d" }} />
                  ) : (
                    <div style={{ width: "38px", height: "38px", borderRadius: "50%", background: "#e63973", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900 }}>
                      {viewingStory.nick.slice(0, 1).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <strong style={{ display: "block", fontSize: "0.92rem", color: "#ffffff" }}>{viewingStory.nick}</strong>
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
                    const found = myDramas.find((x) => x.id === viewingStory.story.dramaId);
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
                "{viewingStory.story.caption}"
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
                    onClick={() => setReading((current) => ({ ...current, [key]: !current[key] }))}>{label}</button>)}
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
                          onClick={() => setProfileSyncRetry((count) => count + 1)}>Riprova sincronizzazione</button>}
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
                      onClick={() => setShowPass((v) => !v)}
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
                  const candidates = myDramas.filter((drama) => {
                    const progress = getP(drama.id);
                    return (!drama.image || /^https?:|^\d+\./i.test(drama.title)) &&
                      !progress.watched && !progress.watchedSpecials?.length && !progress.favorite && !progress.paused && !progress.abandoned && !progress.rating &&
                      !progress.note && !progress.privateReview && !progress.folders?.length;
                  });
                  if (!candidates.length) { alert("Nessun titolo da pulire."); return; }
                  if (!await confirmAction(`Rimuovere ${candidates.length} ${candidates.length === 1 ? "titolo" : "titoli"} senza copertina o con un nome non valido? I titoli con progressi, note, voti, preferiti o liste personali sono esclusi.`)) return;
                  const ids = new Set(candidates.map(({ id }) => id));
                  setMyDramas((current) => current.filter(({ id }) => !ids.has(id)));
                }}
              >
                Controlla titoli importati da pulire
              </button>
                              
                  
                               <button
                  className="sk-pill"
                  style={{ width: "100%", justifyContent: "center", marginTop: "8px", marginBottom: "8px", color: "#9f1239", borderColor: "#9f1239" }}
                  onClick={async () => {
                    const candidates = toStart.filter(({ id }) => {
                      const progress = getP(id);
                      return !progress.favorite && !progress.folders?.length && !progress.rating && !progress.note && !progress.privateReview;
                    });
                    if (!candidates.length) { alert("Nessun titolo da rimuovere da Da iniziare."); return; }
                    if (!await confirmAction(`Rimuovere ${candidates.length} ${candidates.length === 1 ? "titolo" : "titoli"} da Da iniziare? Restano in raccolta e conservano i propri dati.`)) return;
                    setTracker((current) => {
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
            {selectedActor && (
        <div className="sk-overlay" style={{ zIndex: 10020 }}>
          <div className="sk-modal" role="dialog" aria-labelledby="sk-actor-name">
            <button className="sk-back-btn" onClick={() => setSelectedActor(null)} title="Chiudi filmografia">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
            </button>
            <header className="sk-secondary-modal-heading sk-actor-heading">
              <div className="sk-actor-portrait">{selectedActor.photo ? <img src={selectedActor.photo} alt="" /> : <SakuraIcon name="profile" />}</div>
              <h2 id="sk-actor-name">{selectedActor.name}</h2>
              {selectedActor.originalName && selectedActor.originalName !== selectedActor.name &&
                <p className="sk-muted">{selectedActor.originalName}</p>}
              {selectedActor.details?.birth_name && <p className="sk-muted">Nome di nascita · {selectedActor.details.birth_name}</p>}
              <button type="button" className="sk-add-pill"
                aria-pressed={personal.followedActors.some(({ id }) => id === selectedActor.id)}
                onClick={() => personal.toggleActor(selectedActor.id, selectedActor.name)}>
                {personal.followedActors.some(({ id }) => id === selectedActor.id) ? "Attore seguito" : "Segui attore"}
              </button>
              {selectedActor.details?.also_known_as?.length ? <p className="sk-muted">Altri nomi · {selectedActor.details.also_known_as.slice(0, 3).join(" · ")}</p> : null}
              {actorWorks.length > 0 && <p className="sk-muted">Conosciuto per · {[...actorWorks]
                .sort((a, b) => (b.popularity || 0) - (a.popularity || 0)).slice(0, 3).map(({ title }) => title).join(" · ")}</p>}
              {selectedActor.details && <p className="sk-muted">
                {selectedActor.details.works.length} drama · {selectedActor.details.otherWorks.filter(({ format }) => format === "film").length} film
              </p>}
              {actorUpcoming && <p className="sk-muted">In arrivo · {actorUpcoming.title} · {actorUpcoming.firstAir?.split("-").reverse().join("/")}</p>}
              {selectedActor.details?.place_of_birth && <p className="sk-muted">{selectedActor.details.place_of_birth}</p>}
              {selectedActor.details?.birthday && <p className="sk-muted">Data di nascita · <time dateTime={selectedActor.details.birthday}>
                {selectedActor.details.birthday.split("-").reverse().join("/")}
              </time></p>}
            </header>
            {selectedActor.status === "loading" && <p className="sk-catalog-muted" role="status">Caricamento della scheda…</p>}
            {selectedActor.status === "error" && <p className="sk-catalog-muted" role="alert">Impossibile caricare la scheda.</p>}
            {selectedActor.details?.biography && <details className="sk-card sk-actor-bio">
              <summary>Biografia</summary>
              <p>{selectedActor.details.biography}</p>
            </details>}
            {selectedActor.status === "ready" && <>
              <h3 className="sk-drama-section-title">Filmografia · {actorWorks.length}</h3>
              <div className="sk-catalog-sections" role="group" aria-label="Filtra filmografia">
                {[["all", "Tutti"], ["drama", "Drama"], ["film", "Film"], ["variety", "Variety e talk show"], ["upcoming", "In arrivo"], ["watched", "Completati"], ["saved", "In raccolta"]].map(([value, label]) =>
                  <button type="button" key={value} aria-pressed={actorWorkFilter === value} onClick={() => setActorWorkFilter(value)}>{label}</button>)}
              </div>
            </>}
            {selectedActor.status === "ready" && !filteredActorWorks.length && <p className="sk-catalog-muted">Nessun titolo per questo filtro.</p>}
            <div className="sk-grid3">
              {filteredActorWorks.map((work) => {
                const stored = work.format === "drama" ? myDramas.find(({ id }) => id === work.id) : undefined;
                const watched = work.format === "film" ? Object.hasOwn(watchedFilms, work.id) : !!stored && inFolder(stored, "Completati");
                const role = actorRoleLabel(work.character);
                const content = <>
                  <span className="sk-grid-item">{work.image && <img src={work.image} alt="" loading="lazy" />}</span>
                  <span className="sk-grid-title">{work.title}</span>
                  <small className="sk-actor-role">{[
                    work.format === "film" ? "Film" : work.format === "variety" ? "Variety / talk show" : "Drama",
                    role, work.character !== role ? work.character : "", work.firstAir?.slice(0, 4), watched ? "Completato" : stored ? "In raccolta" : "",
                  ].filter(Boolean).join(" · ")}</small>
                </>;
                if (work.format !== "drama") return <a className="sk-actor-work" key={`${work.format}:${work.id}`}
                  href={`https://www.themoviedb.org/${work.format === "film" ? "movie" : "tv"}/${work.id}`}
                  target="_blank" rel="noreferrer">{content}</a>;
                return <div key={`drama:${work.id}`} className="sk-actor-work-tile">
                  <button type="button" className="sk-actor-work"
                    onClick={() => { setLastActor(selectedActor); setSelectedActor(null); void openDrama(work, true); }}>
                    {content}
                  </button>
                  {!stored && <button type="button" className="sk-add-pill"
                    aria-label={`Salva ${work.title} in Da iniziare`}
                    onClick={() => { saveDrama(work); setP(work.id, { watchlist: true }); }}>Salva</button>}
                </div>;
              })}
            </div>
          </div>
        </div>
      )}

      {viewingProfile && (
        <div className="sk-overlay">
          <div className="sk-modal">
            <button className="sk-back-btn" onClick={() => setViewingProfile(null)} title="Torna indietro">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
            </button>
            <div style={{ paddingTop: "56px", textAlign: "center", marginBottom: "16px" }}>
              {viewingProfile.avatar && viewingProfile.avatar.startsWith("data:") ? (
                <img src={viewingProfile.avatar} alt={viewingProfile.nick} style={{ width: "80px", height: "80px", borderRadius: "50%", objectFit: "cover", border: "3px solid #e63973", margin: "0 auto 8px" }} />
              ) : (
                <div style={{ width: "80px", height: "80px", borderRadius: "50%", background: "#fce8ef", border: "3px solid #e63973", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 8px", fontSize: "1.6rem", fontWeight: 900, color: "#e63973" }}>
                  {viewingProfile.nick.slice(0, 1).toUpperCase()}
                </div>
              )}
              <h2 style={{ fontSize: "1.3rem", fontWeight: 900 }}>{viewingProfile.nick}</h2>
              <p className="sk-muted">@{viewingProfile.nick.toLowerCase().replace(/\s+/g, "")}</p>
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
                  <div><h2>Serie pubbliche di {viewingProfile.nick}</h2><p>Le cartelle segrete sono nascoste</p></div>
                </div>
              <div className="sk-grid3">
  {(viewingProfile.myDramas || [])
    .slice(0, 30)
    .map((d: Drama) => (
      <div
        key={d.id}
        onClick={() => {
          setViewingProfile(null);
          openDrama(d);
        }}
      >
        <div className="sk-grid-item">
          {d.image && <img src={d.image} alt={d.title} />}
        </div>
        <div className="sk-grid-title">{d.title}</div>
      </div>
    ))}
</div>  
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
            privateMessages.map((message) => (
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
              <button type="button" className="sk-drama-primary" aria-haspopup="dialog"
                onClick={() => dramaListsDialog.current?.showModal()}>Salva nelle liste</button>
              <button type="button" className="sk-drama-link" aria-pressed={getP(selected.id).favorite}
                onClick={() => { saveDrama(selected); setP(selected.id, (progress) => ({ favorite: !progress.favorite })); }}>Preferiti</button>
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
                ...(progress.folders || []).filter((folder) => folders.includes(folder))].filter(Boolean).join(" · ");
              return summary && <p className="sk-drama-description">{summary}</p>;
            })()}
            <nav className="sk-drama-nav" aria-label="Sezioni della scheda">
              {([["panoramica", "Panoramica"], ["cast", "Cast"], ["episodi", "Episodi"], ["ost", "OST"],
                ["recensioni", "Recensioni"], ["fan", "Discussione"]]).map(([id, label]) => (
                <button type="button" key={id} aria-pressed={dramaSection === id}
                  aria-controls={`sk-drama-panel-${id}`} onClick={() => showDramaSection(id)}>{label}</button>
              ))}
            </nav>
            <section id="sk-drama-panel-panoramica" className="sk-drama-section" aria-label="Panoramica" tabIndex={-1} hidden={dramaSection !== "panoramica"}>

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
                  {selected.providers.map((pr) => (
                    <div key={`${pr.provider_name}:${pr.mode || ""}`} style={{ display: "flex", alignItems: "center", gap: "6px", background: "#fdf6f8", border: "1px solid #efd0dc", padding: "5px 10px", borderRadius: "99px" }}>
                      {pr.logo_path && <img src={getImg(pr.logo_path, "w92")} alt={pr.provider_name} style={{ width: "20px", height: "20px", borderRadius: "50%" }} />}
                      <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "#1f171b" }}>{pr.provider_name}{pr.mode ? ` · ${providerModes[pr.mode]}` : ""}</span>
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
            <p className="sk-drama-description">{selected.description}</p>
            {selectedDramaTags.length > 0 && <ul className="sk-drama-tags" aria-label="Generi e temi">
              {selectedDramaTags.map((tag) => <li key={tag}>{tag}</li>)}
            </ul>}

            {dramaSection === "panoramica" && selected.cast?.length ? (
              <div><h3 className="sk-drama-section-title">Cast principale</h3>
            {selected.cast && selected.cast.length > 0 && (
              <div className="sk-drama-cast" aria-label="Cast">
                {selected.cast.slice(0, 5).map((actor) => (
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
                  {selected.similar.map((sim) => (
                    <div className="sk-poster" key={sim.id} style={{ width: "92px" }} onClick={() => openDrama(sim)}>
                      <img src={sim.image} alt={sim.title} style={{ width: "92px", height: "136px" }} />
                    </div>
                  ))}
                </div>
              </div>
            )}

            </section>
            <section id="sk-drama-panel-cast" className="sk-drama-section" aria-label="Cast" tabIndex={-1} hidden={dramaSection !== "cast"}>
            <h3 className="sk-drama-section-title">Cast</h3>
            {!selected.cast?.length && <p className="sk-muted">Cast non disponibile.</p>}
            {selected.cast && selected.cast.length > 0 && (
              <div className="sk-drama-cast" aria-label="Cast">
                {selected.cast.map((actor) => (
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
            <section id="sk-drama-panel-episodi" className="sk-drama-section" aria-label="Episodi" tabIndex={-1} hidden={dramaSection !== "episodi"}>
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
                setP(selected.id, (progress) => {
                  const specials = progress.watchedSpecials || [];
                  return { watchedSpecials: specials.includes(episode) ? specials.filter((item) => item !== episode) : [...specials, episode] };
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
              const changeRewatch = (change: number) => setP(selected.id, (current) => current.rewatch && current.rewatch.watched === rewatch?.watched ? {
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
                    setP(selected.id, (current) => current.rewatch ? {} : { rewatch: { watched: 0, episodeCount } });
                  }}>
                  Inizia rewatch
                </button> : <>
                  <p>{rewatch.watched} di {rewatch.episodeCount} episodi rivisti</p>
                  <div className="sk-season-actions">
                    {rewatch.watched < rewatch.episodeCount ? <button type="button" className="sk-add-pill" onClick={() => changeRewatch(1)}>
                      Segna rivisto episodio {rewatch.watched + 1}
                    </button> : <button type="button" className="sk-catalog-button" onClick={() => setP(selected.id, (current) =>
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
            <section id="sk-drama-panel-ost" className="sk-drama-section" aria-label="OST" tabIndex={-1} hidden={dramaSection !== "ost"}>
            <div className="sk-card">
              <h3 className="sk-drama-section-title" id="sk-drama-ost" tabIndex={-1}>Colonna sonora</h3>
              <p className="sk-muted">I collegamenti aprono il servizio musicale esterno.</p>
              <div className="sk-drama-provider-links">
                <a className="sk-drama-link" href={`https://www.youtube.com/results?search_query=${encodeURIComponent(selected.title + " OST full playlist")}`} target="_blank" rel="noreferrer">OST su YouTube</a>
                <a className="sk-drama-link" href={`https://open.spotify.com/search/${encodeURIComponent(selected.title + " OST")}`} target="_blank" rel="noreferrer">OST su Spotify</a>
              </div>
            </div>
            </section>
            <section id="sk-drama-panel-recensioni" className="sk-drama-section" aria-label="Recensioni" tabIndex={-1} hidden={dramaSection !== "recensioni"}>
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
                {MOOD_TAGS.map((tag) => {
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
                  {selected.reviews.map((review, index) => (
                    <DramaReview key={`${review.id || index}:${review.content}`} review={review}
                      automatic={automaticReviewTranslation} />
                  ))}
                </div>
              </div>
            )}
                        
            </section>
            <section id="sk-drama-panel-fan" className="sk-drama-section" aria-label="Discussione" tabIndex={-1} hidden={dramaSection !== "fan"}>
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
        {chatMsgs.every((message) => preferences.hidden.includes(message.uid || "")) ? (
          <p className="sk-muted" style={{ fontSize: "0.78rem" }}>
            Nessun commento ancora. Scrivi il primo.
          </p>
        ) : chatMsgs.filter((message) => !preferences.hidden.includes(message.uid || "")).map((m) => {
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
                  onClick={() => setRevealedIds((current) => [...current, m.id])}>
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
              <details className="sk-drama-folder-picker" key={selected.id}>
                <summary>Aggiungi a una lista</summary>
                <div className="sk-drama-folder-options">
                  {folders.filter((folder) => !myDramas.some((drama) => drama.id === selected.id) ||
                    !(getP(selected.id).folders || []).includes(folder)).map((folder) => (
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
                    setP(selected.id, (progress) => ({ paused: !progress.paused, abandoned: false }));
                  }}>
                  {getP(selected.id).paused ? "Riprendi visione" : "Metti in pausa"}
                </button>
                <button type="button" className="sk-drama-link" aria-pressed={!!getP(selected.id).abandoned}
                  onClick={() => {
                    saveDrama(selected);
                    setP(selected.id, (progress) => ({ abandoned: !progress.abandoned, paused: false }));
                  }}>
                  {getP(selected.id).abandoned ? "Togli da Abbandonati" : "Sposta in Abbandonati"}
                </button>
                {myDramas.some((drama) => drama.id === selected.id) && (
                  <button type="button" className="sk-drama-link" onClick={async () => {
                    dramaListsDialog.current?.close();
                    if (!await confirmAction(`Rimuovere «${selected.title}» dalla raccolta? Il titolo non apparirà più nelle liste o nelle statistiche finché non lo aggiungi di nuovo.`)) return;
                    setMyDramas((current) => current.filter((drama) => drama.id !== selected.id));
                    setP(selected.id, { watchlist: false });
                  }}>Rimuovi dalla raccolta</button>
                )}
              </div>

              {(getP(selected.id).folders || []).length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                  {(getP(selected.id).folders || []).map((f) => (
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

      {showInstallHelp && (
        <div className="sk-overlay sk-install-overlay">
          <section className="sk-modal sk-install-help" role="dialog" aria-labelledby="sk-install-title">
            <h2 id="sk-install-title">Installa Sakura Universe</h2>
            {appleMobile
              ? <p>Apri Sakura Universe in Safari. Tocca «Condividi», poi «Aggiungi alla schermata Home».</p>
              : <p>Apri il menu del browser e scegli «Installa app» o «Aggiungi a schermata Home».</p>}
            <button type="button" className="sk-add-pill" autoFocus onClick={() => setShowInstallHelp(false)}>Chiudi</button>
          </section>
        </div>
      )}

      {reportTarget && <CommunityReport target={reportTarget} onClose={() => setReportTarget(undefined)}
        onSend={(reason, details) => sendCommunityReport(reportTarget, reason, details)} />}

      <dialog ref={confirmation} className="sk-confirm-dialog" aria-labelledby="sk-confirm-title" aria-describedby="sk-confirm-message" onClose={(event) => {
        const resolve = resolveConfirmation.current;
        resolveConfirmation.current = null;
        resolve?.(event.currentTarget.returnValue === "confirm");
      }}>
        <form method="dialog">
          <h2 id="sk-confirm-title">Conferma l’azione</h2>
          <p id="sk-confirm-message">{confirmationMessage}</p>
          <footer>
            <button type="submit" className="sk-add-pill" value="cancel" autoFocus>Annulla</button>
            <button type="submit" className="sk-catalog-button" value="confirm">Conferma</button>
          </footer>
        </form>
      </dialog>

      <nav className="sk-universe-nav" aria-label="Navigazione principale">
        <button type="button" aria-current={nav === "Home" ? "page" : undefined} onClick={() => navigate("Home")}>
          <SakuraIcon name="home" /><span>Home</span>
        </button>
        <button type="button" aria-current={nav === "News" ? "page" : undefined} onClick={() => navigate("News")}>
          <SakuraIcon name="news" /><span>News</span>
        </button>
        <button type="button" className="sk-universe-center" aria-label="Catalogo Drama"
          aria-current={nav === "Discover" ? "page" : undefined} onClick={() => navigate("Discover")}>
          <span className="sk-universe-emblem"><SakuraFlower /></span><span>Drama</span>
        </button>
        <button type="button" aria-current={nav === "Ost" ? "page" : undefined} onClick={() => navigate("Ost")}>
          <SakuraIcon name="ost" /><span>OST</span>
        </button>
        <button type="button" aria-current={nav === "Community" ? "page" : undefined} onClick={() => navigate("Community")}>
          <SakuraIcon name="community" /><span>Community</span>
        </button>
        <button type="button" aria-current={["Profile", "Lists", "Watch", "Calendar"].includes(nav) ? "page" : undefined}
          onClick={() => { setActiveFolder(""); navigate("Profile"); }}>
          <SakuraIcon name="profile" /><span>Profilo</span>
        </button>
      </nav>
    </main>
  );
}
export default App;
