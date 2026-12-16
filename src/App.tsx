import { isOwner } from "./Tagging";
import { completedIds } from "./recommendationRules";
import { useState, useEffect, useMemo, useRef } from "react";
import "./App.css";
import "./SakuraPhase4.css";
import { DramaCatalog } from "./DramaCatalog";
import { createCatalogApi, platforms } from "./catalogData";
import type { TmdbTvItem } from "./catalogData";
import { SakuraIntro } from "./SakuraIntro";
import { SakuraNews, type NewsView } from "./SakuraNews";
import { SakuraOst } from "./SakuraOst";
import { SakuraHome, SakuraMasthead } from "./SakuraHome";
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
import { DramaPanel } from "./DramaPanel";
import { ActorPanel } from "./ActorPanel";
import { AppOverlays } from "./AppOverlays";
import { SocialModalsPanel } from "./SocialModalsPanel";
import { StorySettingsPanel } from "./StorySettingsPanel";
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
  const [newsCategory, setNewsCategory] = useState<NewsView>("Uscite");
  const [nav, setNavState] = useState<"Home" | "Discover" | "Reminders" | "News" | "Ost" | "Watch" | "Lists" | "Calendar" | "Community" | "Profile">(() => {
    try { return (sessionStorage.getItem("sakura:nav") as any) || "Home"; } catch { return "Home"; }
  });
  const setNav = (page: any) => {
    try { sessionStorage.setItem("sakura:nav", typeof page === "function" ? page(nav) : page); } catch { /* ignore */ }
    setNavState(page);
  };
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
    trending, latest, upcoming, onAirShows, scheduleStatus,
    selectedCalDay, setSelectedCalDay,
    calendarFollowedOnly, setCalendarFollowedOnly,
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
    shareCommunityPost, toggleCommunityLike, toggleCommentLike, addCommunityComment, deleteCommunityPost,
    reactToStory, toggleFollowUser, loadChat, sendChat, removeUserFromApp, restoreUserToApp,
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
    if (user?.uid && sharedPost.current) setNav("Home");
  }, [user?.uid]);

  useEffect(() => {
    if ((nav !== "Community" && nav !== "Home") || communityView !== "feed" || savedFeed || clubFilter || communityFeedStatus !== "ready" || !sharedPost.current) return;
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
  const [postsSeenAt, setPostsSeenAt] = useState(() => Number(localStorage.getItem("sakura:posts-seen") || 0));
  const newPosts = communityPosts.filter((post) => post.authorUid !== user?.uid && post.createdAt > postsSeenAt).length;
  const [fansSeen, setFansSeen] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem("sakura:fans-seen") || "[]"); } catch { return []; } });
  const allFanUids = [...new Set([...communityUsers.map((fan: any) => fan.uid), ...communityPosts.map((post: any) => post.authorUid)].filter((uid) => uid && uid !== user?.uid))];
  const newFans = user?.nick === "Sakura86" && fansSeen.length ? communityUsers.filter((fan: any) => fan.uid !== user?.uid && fan.joinedAt && !fansSeen.includes(fan.uid)).map((fan: any) => fan.uid) : [];
  useEffect(() => {
    if (communityFeedStatus === "ready" && allFanUids.length && !fansSeen.length) { setFansSeen(allFanUids); try { localStorage.setItem("sakura:fans-seen", JSON.stringify(allFanUids)); } catch {} }
  }, [allFanUids.join(",")]);
  useEffect(() => {
    if (nav === "Community" && communityPosts.length) {
      const latest = Math.max(...communityPosts.map((post) => post.createdAt));
      setPostsSeenAt(latest);
      try { localStorage.setItem("sakura:posts-seen", String(latest)); } catch { /* ignore */ }
    }
  }, [nav, communityPosts]);
  const sakuraCollection = useMemo<Drama[]>(() => {
    if (!user || !profileReady) return [];
    if (isOwner(user.nick)) {
      const ids = new Set(completedIds(myDramas, tracker));
      const completed = myDramas.filter(d => ids.has(d.id));
      return completed.length ? completed : myDramas.filter(d => (tracker[d.id]?.watched || 0) > 0);
    }
    const owners = communityUsers.filter(fan => typeof fan.nick === "string" && isOwner(fan.nick) && Array.isArray(fan.sakuraPickIds));
    const owner = owners.length === 1 ? owners[0] : null;
    if (!owner || owner.isPrivate || !Array.isArray(owner.myDramas)) return [];
    const ids = new Set(owner.sakuraPickIds);
    return owner.myDramas.filter((d: Drama) => d && ids.has(d.id));
  }, [user, profileReady, myDramas, tracker, secretFolders, isPrivateProfile, communityUsers]);
  const picksCache = useRef<Drama[]>([]);
  if (!picksCache.current.length) {
    try { picksCache.current = JSON.parse(localStorage.getItem("sakura:picks-cache") || "[]"); } catch { picksCache.current = []; }
  }
  if (sakuraCollection.length && sakuraCollection !== picksCache.current) {
    picksCache.current = sakuraCollection;
    try { localStorage.setItem("sakura:picks-cache", JSON.stringify(sakuraCollection.slice(0, 60))); } catch { /* ignore */ }
  }
  const stableCollection = sakuraCollection.length ? sakuraCollection : picksCache.current;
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
        onReminders={openReminders} unreadReminders={(personal.reminders.seasons ? reminderInbox.unread : 0) + personal.unread + unreadReplies.length + newPosts + newFans.length} />

      {nav === "Home" && (
        <SakuraHome dramas={stableCollection} progress={continueWatching}
          loadProviders={catalogApi.italianProviders}
          onWatch={() => navigate("Watch")} onMark={(drama, episode) => updateEpisode(drama, episode, true)}
          loading={loading || !profileReady} onCatalog={() => navigate("Discover")} onOpenDrama={openDrama}>
          <div className="sk-home-more" role="group" aria-label="Altre sezioni Sakura">
            <button type="button" className="sk-home-destination" onClick={() => navigate("Community")}>
              <img className="sk-home-destination-cover" src="/community-banner.jpg" alt="" width="900" height="300" />
              {newPosts > 0 && <span className="sk-new-badge">{newPosts} {newPosts === 1 ? "nuovo post" : "nuovi post"}</span>}
              <span className="sk-home-destination-copy">
                <strong>Sakura<br />Community</strong>
                <b>Entra <span aria-hidden="true">→</span></b>
              </span>
            </button>
            <button type="button" className="sk-home-destination sk-home-destination-ost" onClick={() => navigate("Ost")}>
              <img className="sk-home-destination-cover" src="/ost-banner.jpg" alt="" width="900" height="300" />
              <span className="sk-home-destination-copy">
                <strong>Colonne<br />sonore</strong>
                <b>Ascolta <span aria-hidden="true">→</span></b>
              </span>
            </button>
          </div>
        </SakuraHome>
      )}

      {nav === "Home" && canInstallApp && !dismissInstallCard && (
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
          communityFeedStatus={communityFeedStatus} communityReplies={communityReplies} communityPosts={communityPosts} communityUsers={communityUsers} newFanUids={newFans}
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
        <SakuraNews loadNews={catalogApi.newsPage} loadPlatforms={catalogApi.newsPlatforms}
          latest={latest} upcoming={upcoming} onOpenDrama={openDrama} category={newsCategory} onCategory={setNewsCategory} />
        {newsCategory === "Annunci" && personal.actorReleases.length > 0 && <section className="sk-card sk-personal-panel" aria-labelledby="sk-actor-releases">
          <h2 id="sk-actor-releases">In arrivo con gli attori che segui</h2>
          <ul className="sk-personal-events">
            {personal.actorReleases.slice(0, 5).map(({ drama, actor }) => <li key={drama.id}>
              <button type="button" className="sk-sec-link" onClick={() => void openDrama(drama)}>{drama.title}</button>
              <span>Con {actor}</span>
              <time dateTime={drama.firstAir}>{drama.firstAir?.split("-").reverse().join("/")}</time>
            </li>)}
          </ul>
        </section>}
        {newsCategory === "On Air" && <div id="sk-news-calendar">
          <CalendarPanel activeCalObj={activeCalObj} setSelectedCalDay={setSelectedCalDay}
            calendarFollowedOnly={calendarFollowedOnly} setCalendarFollowedOnly={setCalendarFollowedOnly}
            calDays={calDays} selectedCalDay={selectedCalDay} dayShows={dayShows}
            scheduleStatus={scheduleStatus} openDrama={openDrama} />
        </div>}
        </>
      )}
      {nav === "Watch" && (
        <WatchPanel continueWatching={continueWatching} toStart={toStart}
          openDrama={openDrama} updateEpisode={updateEpisode} navigate={navigate} />
      )}
      {nav === "Profile" && (
        <ProfilePanel cover={cover} coverPos={coverPos} setCoverPos={setCoverPos}
          handleCoverUpload={handleCoverUpload} setCover={setCover} setAvatar={setAvatar} avatar={avatar} userNick={user.nick}
          handleAvatarUpload={handleAvatarUpload} isPrivateProfile={isPrivateProfile}
          setIsPrivateProfile={setIsPrivateProfile} totEp={totEp} doneCount={doneCount}
          filmCount={filmCount} folders={folders} completedRewatches={completedRewatches}
          setActiveFolder={setActiveFolder} navigate={navigate} setShowSettings={setShowSettings} shareApp={shareApp}
          catalogApi={catalogApi} viewingHistory={viewingHistory} hasStory={Boolean(hasOwnStory)} onStoryTap={() => { if (hasOwnStory && myStory) setViewingStory({ uid: user.uid, nick: user.nick, avatar, story: myStory }); else { setNav("Community"); setCommunityView("stories"); openStoryCreator(); } }} />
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
          setSelectedListTitles={setSelectedListTitles} openDrama={openDrama} setP={setP} />
      )}
      {nav === "Community" && (
        <CommunityPanel weeklyQuestion={community.weeklyQuestion} setWeeklyQuestion={community.setWeeklyQuestion} addCommunityComment={addCommunityComment} avatar={avatar} clubDraft={clubDraft} clubFilter={clubFilter} communityCommentDrafts={communityCommentDrafts} communityFeedStatus={communityFeedStatus} communityHeader={communityHeader} communityNotice={communityNotice} communityPostImage={communityPostImage} communityPostLoading={communityPostLoading} communityPostSpoiler={communityPostSpoiler} communityPostSpoilerEpisode={communityPostSpoilerEpisode} communityPostText={communityPostText} communityPosts={communityPosts} communityUsers={communityUsers} newFanUids={newFans} communityView={communityView} composerOpen={composerOpen} confirmAction={confirmAction} dbFetch={dbFetch} deleteCommunityPost={deleteCommunityPost} fanQuery={fanQuery} followBoxTab={followBoxTab} followingUids={followingUids} getP={getP} handleCommunityPostImage={handleCommunityPostImage} handleStoryPhotoUpload={handleStoryPhotoUpload} hasOwnStory={hasOwnStory} loadCommunity={loadCommunity} loadCommunityPosts={loadCommunityPosts} loadPrivateInbox={loadPrivateInbox} myDramas={myDramas} myFollowers={myFollowers} myStory={myStory} openCommunityComments={openCommunityComments} openCommunityReport={openCommunityReport} openPrivateChat={openPrivateChat} openStoryCreator={openStoryCreator} pollDraft={pollDraft} postDramaId={postDramaId} postInput={postInput} postMenu={postMenu} preferenceUid={preferenceUid} preferences={preferences} privateInboxLoading={privateInboxLoading} publishCommunityPost={publishCommunityPost} removePrivateChat={removePrivateChat} revealedCommunityPostIds={revealedCommunityPostIds} reviewDraft={reviewDraft} savedFeed={savedFeed} setClubDraft={setClubDraft} setClubFilter={setClubFilter} setCommunityCommentDrafts={setCommunityCommentDrafts} setCommunityNotice={setCommunityNotice} setCommunityPostImage={setCommunityPostImage} setCommunityPostSpoiler={setCommunityPostSpoiler} setCommunityPostSpoilerEpisode={setCommunityPostSpoilerEpisode} setCommunityPostText={setCommunityPostText} setCommunityPosts={setCommunityPosts} setCommunityPreferences={setCommunityPreferences} setCommunityReplyTarget={setCommunityReplyTarget} setComposerOpen={setComposerOpen} setFanQuery={setFanQuery} setFollowBoxTab={setFollowBoxTab} setMyStory={setMyStory} setOpenCommunityComments={setOpenCommunityComments} setPollDraft={setPollDraft} setPostDramaId={setPostDramaId} setPostMenu={setPostMenu} setRevealedCommunityPostIds={setRevealedCommunityPostIds} setReviewDraft={setReviewDraft} setSavedFeed={setSavedFeed} setShowStoryCreator={setShowStoryCreator} setStoryCaption={setStoryCaption} setStoryCustomImg={setStoryCustomImg} setStoryDramaId={setStoryDramaId} setViewingProfile={setViewingProfile} setViewingStory={setViewingStory} shareApp={shareApp} shareCommunityPost={shareCommunityPost} shareablePostDramas={shareablePostDramas} showCommunityView={showCommunityView} showStoryCreator={showStoryCreator} storyCaption={storyCaption} storyCustomImg={storyCustomImg} storyDramaId={storyDramaId} toggleCommunityLike={toggleCommunityLike} toggleCommentLike={toggleCommentLike} toggleCommunityPreference={toggleCommunityPreference} toggleFollowUser={toggleFollowUser} blockedUids={community.blockedUids} removeUserFromApp={removeUserFromApp} restoreUserToApp={restoreUserToApp} visibleFans={visibleFans} visibleInbox={visibleInbox} visiblePosts={visiblePosts} user={user} />
      )}
      <StorySettingsPanel communityUsers={communityUsers} setViewingProfile={setViewingProfile} authEmail={authEmail} authMode={authMode} authMsg={authMsg} authNick={authNick} authPass={authPass} automaticReviewTranslation={automaticReviewTranslation} canInstallApp={canInstallApp} confirmAction={confirmAction} deleteAccount={deleteAccount} folders={folders} getP={getP} handleAuth={handleAuth} handleResetPassword={handleResetPassword} installApp={installApp} lastProfileSync={lastProfileSync} listStyle={listStyle} logoutUser={logoutUser} myDramas={myDramas} online={online} openDrama={openDrama} personal={personal} preferredPlatforms={preferredPlatforms} profileReady={profileReady} profileSyncState={profileSyncState} reactToStory={reactToStory} reading={reading} restoreCollection={restoreCollection} secretFolders={secretFolders} setAuthEmail={setAuthEmail} setAuthMode={setAuthMode} setAuthNick={setAuthNick} setAuthPass={setAuthPass} setAutomaticReviewTranslation={setAutomaticReviewTranslation} setMyDramas={setMyDramas} setProfileSyncRetry={setProfileSyncRetry} setReading={setReading} setRevealedIds={setRevealedIds} setShowImport={setShowImport} setShowPass={setShowPass} setShowPrivacy={setShowPrivacy} setShowSettings={setShowSettings} setSpoilerPreference={setSpoilerPreference} setTheme={setTheme} setTitleLanguage={setTitleLanguage} setTracker={setTracker} setViewingStory={setViewingStory} showPass={showPass} showSettings={showSettings} spoilerPreferenceKey={spoilerPreferenceKey} strictSpoilers={strictSpoilers} theme={theme} titleLanguage={titleLanguage} toStart={toStart} togglePreferredPlatform={togglePreferredPlatform} tracker={tracker} user={user} viewingStory={viewingStory} watchedFilms={watchedFilms} />
      <ActorPanel actorUpcoming={actorUpcoming} actorWorkFilter={actorWorkFilter} actorWorks={actorWorks} filteredActorWorks={filteredActorWorks} inFolder={inFolder} myDramas={myDramas} openDrama={openDrama} personal={personal} saveDrama={saveDrama} selectedActor={selectedActor} setActorWorkFilter={setActorWorkFilter} setLastActor={setLastActor} setP={setP} setSelectedActor={setSelectedActor} watchedFilms={watchedFilms} />
      <SocialModalsPanel activePrivateConversation={activePrivateConversation} bulkText={bulkText} closePrivateChat={closePrivateChat} followingUids={followingUids} handleBulkImport={handleBulkImport} loading={loading} openDrama={openDrama} openPrivateChat={openPrivateChat} privateChatLoading={privateChatLoading} privateChatTarget={privateChatTarget} privateMessageText={privateMessageText} privateMessages={privateMessages} removePrivateChat={removePrivateChat} sendPrivateMessage={sendPrivateMessage} setBulkText={setBulkText} setPrivateMessageText={setPrivateMessageText} setShowImport={setShowImport} setShowPrivacy={setShowPrivacy} setViewingProfile={setViewingProfile} showImport={showImport} showPrivacy={showPrivacy} toggleFollowUser={toggleFollowUser} user={user} viewingProfile={viewingProfile} />
      <DramaPanel setWeeklyQuestion={community.setWeeklyQuestion} addFolder={addFolder} addDramaToFolder={addDramaToFolder} addEp={addEp} automaticReviewTranslation={automaticReviewTranslation} avatar={avatar} catalogApi={catalogApi} chatEp={chatEp} chatMsgs={chatMsgs} chatSpoiler={chatSpoiler} chatText={chatText} communityPostImage={communityPostImage} communityPostText={communityPostText} confirmAction={confirmAction} dbFetch={dbFetch} detailArtwork={detailArtwork} displayedDramaTitle={displayedDramaTitle} dramaListsDialog={dramaListsDialog} dramaSection={dramaSection} folders={folders} getImg={getImg} getP={getP} lastActor={lastActor} loadChat={loadChat} markUpToEpisode={markUpToEpisode} myDramas={myDramas} navigate={navigate} openActor={openActor} openCommunityReport={openCommunityReport} openDrama={openDrama} personal={personal} postInput={postInput} preferences={preferences} revealedIds={revealedIds} saveDrama={saveDrama} selected={selected} selectedDramaTags={selectedDramaTags} sendChat={sendChat} sendingChat={sendingChat} setChatEp={setChatEp} setChatSpoiler={setChatSpoiler} setChatText={setChatText} setClubDraft={setClubDraft} setClubFilter={setClubFilter} setCommunityPostImage={setCommunityPostImage} setCommunityPostSpoiler={setCommunityPostSpoiler} setCommunityPostSpoilerEpisode={setCommunityPostSpoilerEpisode} setCommunityPostText={setCommunityPostText} setCommunityView={setCommunityView} setComposerOpen={setComposerOpen} setLastActor={setLastActor} setMyDramas={setMyDramas} setP={setP} setPollDraft={setPollDraft} setRevealedIds={setRevealedIds} setReviewDraft={setReviewDraft} setSavedFeed={setSavedFeed} setSelected={setSelected} setSelectedActor={setSelectedActor} showDramaSection={showDramaSection} strictSpoilers={strictSpoilers} toggleDramaWatchlist={toggleDramaWatchlist} toggleEpisode={toggleEpisode} toggleFolder={toggleFolder} user={user} watchedEpisodes={watchedEpisodes} />
      <AppOverlays appleMobile={appleMobile} confirmation={confirmation} confirmationMessage={confirmationMessage} nav={nav} navigate={navigate} reportTarget={reportTarget} resolveConfirmation={resolveConfirmation} sendCommunityReport={sendCommunityReport} setActiveFolder={setActiveFolder} setReportTarget={setReportTarget} setShowInstallHelp={setShowInstallHelp} showInstallHelp={showInstallHelp} />
    </main>
  );
}
export default App;
