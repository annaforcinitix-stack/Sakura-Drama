import { DramaReview } from "./DramaReview";
import type { ReviewItem } from "./DramaReview";
import { CommunityPoll, pollOptions } from "./CommunityPoll";
import { CommunityReport } from "./CommunityReport";
import type { ReportTarget } from "./CommunityReport";
import { SeasonEpisodes } from "./SeasonEpisodes";
import { CollectionBackup } from "./CollectionBackup";
import type { CollectionData } from "./CollectionBackup";
import { ProfileStatistics } from "./ProfileStatistics";
import { useState, useEffect, useMemo, useRef } from "react";
import { WatchProgress } from "./WatchProgress";
import { usePersonalDrama } from "./personalDrama";
import "./App.css";
import "./SakuraPhase4.css";
import { DramaSheet } from "./DramaSheet";
import { DramaCatalog } from "./DramaCatalog";
import { actorRoleLabel, asianRegions, createCatalogApi, dramaTags, excludedSeriesGenres, excludedSeriesKeywords, isAsianDrama, localDateString, platforms } from "./catalogData";
import type { ActorDetails, TitleLanguage, TmdbTvItem } from "./catalogData";
import { SakuraIntro } from "./SakuraIntro";
import { SakuraLists, builtInLists } from "./SakuraLists";
import type { ListStyle } from "./SakuraLists";
import { SeasonReminders, useSeasonReminders } from "./SeasonReminders";
import { SakuraNews } from "./SakuraNews";
import { SakuraOst } from "./SakuraOst";
import { SakuraFlower, SakuraHome, SakuraIcon, SakuraMasthead } from "./SakuraHome";

type InstallPrompt = Event & { prompt: () => Promise<unknown>; userChoice: Promise<{ outcome: string }> };

const providerModes = { flatrate: "Abbonamento", free: "Gratis", ads: "Con pubblicità", rent: "Noleggio", buy: "Acquisto" } as const;
type Provider = { provider_name: string; logo_path: string; mode?: keyof typeof providerModes };
export type CastMember = {
  original_name?: string;
  id?: number;
  name: string;
  profile_path: string;
  knownFor?: string;
  character?: string;
};

export type Drama = { id: number; genreIds?: number[]; keywordNames?: string[]; originalTitle?: string; popularity?: number; title: string; country: string; episodes: number; runtime?: number; broadcastStatus?: string; italyRating?: string; voteCount?: number; image: string; backdrop?: string; firstAir?: string; nextAirDate?: string; nextEpNum?: number; description: string; score?: string; providers?: Provider[]; watchLink?: string; trailerKey?: string; cast?: CastMember[]; reviews?: ReviewItem[]; similar?: Drama[]; };
export type Prog = { watched: number; watchedList?: number[]; watchedSpecials?: number[]; rating: number; mood?: string; note: string; favorite: boolean; watchlist: boolean; paused?: boolean; abandoned?: boolean; privateReview?: string; rewatch?: { episodeCount: number; watched: number }; rewatches?: number; folders?: string[]; };
type ChatMsg = {
  id: string;
  uid?: string;
  user: string;
  avatar?: string;
  ep: string;
  text: string;
  spoiler: boolean;
  time: string;
};
type UserAcc = {
  uid: string;
  email: string;
  nick: string;
  avatar?: string;
  token: string;
  refreshToken: string;
  expiresAt: number;
};

type ActorSheet = { id: number; name: string; originalName?: string; photo: string; details?: ActorDetails; status: "loading" | "ready" | "error" };

type PrivateMessage = {
  id: string;
  uid: string;
  user: string;
  avatar?: string;
  text: string;
  time: number;
};

type PrivateInboxItem = {
  conversationId: string;
  otherUid: string;
  otherNick: string;
  otherAvatar?: string;
  lastReadAt?: number;
  hiddenAt?: number;
  unreadCount?: number;
  preview?: string;
  previewTime?: number;
};

type StoryItem = { dramaId: number; dramaTitle: string; dramaImage: string; epText: string; caption: string; createdAt: number; };
type CommunityComment = {
  id: string;
  authorUid: string;
  nick: string;
  avatar: string;
  text: string;
  createdAt: number;
  replyTo?: string;
};

const communityClubs = [
  ["k-drama", "K-drama"], ["c-drama", "C-drama"], ["bl-gl", "BL e GL"], ["ost", "Colonne sonore"],
] as const;

type CommunityPost = {
  id: string;
  authorUid: string;
  nick: string;
  avatar: string;
  text: string;
  imageUrl: string;
  spoiler?: boolean;
  kind?: "review";
  club?: string;
  poll?: { options: string[] };
  pollVotes?: Record<string, number>;
  spoilerEpisode?: string;
  drama?: { id: number; title: string };
  createdAt: number;
  likes?: Record<string, boolean>;
  comments?: Record<string, CommunityComment>;
};

const emptyP: Prog = { watched: 0, watchedList: [], rating: 0, mood: "", note: "", favorite: false, watchlist: false, paused: false, folders: [] };
const TMDB_KEY = "aa42ad4e52389dea86cb075582175d0d";
const FB_KEY = "AIzaSyAHtuJf_D12AycygcMEcoQcKvpYF89nPFA";
const getTmdb = () => "https://" + ["api", "themoviedb", "org"].join(".") + "/3";
const getImg = (path: string, size = "w342") => (path ? "https://" + ["image", "tmdb", "org"].join(".") + "/t/p/" + size + path : "");
const catalogApi = createCatalogApi(getTmdb(), TMDB_KEY, getImg);
const getChatDb = () => "https://" + ["sakura-drama-chat-default-rtdb", "firebaseio", "com"].join(".");
const getAuthApi = () => "https://" + ["identitytoolkit", "googleapis", "com"].join(".") + "/v1";

const MOOD_TAGS = ["😭 Ho pianto", "😱 Colpo di scena", "💔 Second Lead", "🔥 Capolavoro", "🥰 Dolcissimo", "😂 Divertentissimo"];

const mapTmdb = (items: TmdbTvItem[]) => items.map(catalogApi.mapDrama);

function normalizeFanSearch(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("it");
}

function readCommunityPreference(key: string) {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

function App() {
  const [nav, setNav] = useState<"Home" | "Discover" | "Reminders" | "News" | "Ost" | "Watch" | "Lists" | "Calendar" | "Community" | "Profile">("Home");
  const catalogSearchInput = useRef<HTMLInputElement>(null);
  const [trending, setTrending] = useState<Drama[]>([]);
  const [trailers, setTrailers] = useState<Drama[]>([]);
  const [latest, setLatest] = useState<Drama[]>([]);
  const [upcoming, setUpcoming] = useState<Drama[]>([]);
  const [onAirShows, setOnAirShows] = useState<Drama[]>([]);
  const [scheduleStatus, setScheduleStatus] = useState<"loading" | "ready" | "error">("loading");
  const [selectedCalDay, setSelectedCalDay] = useState<number>(0);
  const [calendarFollowedOnly, setCalendarFollowedOnly] = useState(false);
  const [homeLoading, setHomeLoading] = useState(false);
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
  const [reading, setReading] = useState<{ large: boolean; contrast: boolean; reduced: boolean }>(() => {
    try {
      const stored = JSON.parse(localStorage.getItem("sakura_accessibility") || "{}");
      return { large: stored?.large === true, contrast: stored?.contrast === true, reduced: stored?.reduced === true };
    } catch { return { large: false, contrast: false, reduced: false }; }
  });
  useEffect(() => {
    const root = document.documentElement;
    root.toggleAttribute("data-sakura-large", reading.large);
    root.toggleAttribute("data-sakura-contrast", reading.contrast);
    root.toggleAttribute("data-sakura-reduced", reading.reduced);
    try { localStorage.setItem("sakura_accessibility", JSON.stringify(reading)); } catch {}
  }, [reading]);
  const [automaticReviewTranslation, setAutomaticReviewTranslation] = useState(() =>
    localStorage.getItem("sakura:auto-review-translation") === "on");
  const [titleLanguage, setTitleLanguage] = useState<TitleLanguage>(() => {
    try {
      const language = localStorage.getItem("sakura_title_language");
      return language === "italian" || language === "original" ? language : "international";
    } catch { return "international"; }
  });
  const [localizedTitle, setLocalizedTitle] = useState<{ id: number; title: string }>();
  const [theme, setTheme] = useState(() => {
    try { const value = localStorage.getItem("sakura_theme"); return value === "night" || value === "day" ? value : "system"; } catch { return "day"; }
  });
  useEffect(() => {
    const scheme = window.matchMedia("(prefers-color-scheme: dark)");
    const applyTheme = () => {
      const night = theme === "night" || (theme === "system" && scheme.matches);
      document.documentElement.dataset.sakuraTheme = night ? "night" : "day";
      document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.setAttribute("content", night ? "#201622" : "#54213f");
    };
    applyTheme();
    if (theme === "system") scheme.addEventListener("change", applyTheme);
    try { localStorage.setItem("sakura_theme", theme); } catch { /* The theme still applies for this session. */ }
    return () => scheme.removeEventListener("change", applyTheme);
  }, [theme]);

  const [detailArtwork, setDetailArtwork] = useState({ id: 0, url: "" });
  const [selected, setSelected] = useState<Drama | null>(null);
  const [dramaSection, setDramaSection] = useState("panoramica");
  const dramaListsDialog = useRef<HTMLDialogElement>(null);

  function showDramaSection(section: string, focus = false) {
    setDramaSection(section);
    window.requestAnimationFrame(() => {
      const panel = document.getElementById(`sk-drama-panel-${section}`);
      panel?.scrollIntoView({ block: "start" });
      if (focus) panel?.focus({ preventScroll: true });
    });
  }
  const selectedDramaTags = selected ? dramaTags(selected.genreIds, selected.keywordNames) : [];
  const displayedDramaTitle = selected && (titleLanguage === "original" ? selected.originalTitle || selected.title :
    titleLanguage === "italian" && localizedTitle?.id === selected.id ? localizedTitle.title || selected.title : selected.title);
  useEffect(() => {
    if (!selected?.id || titleLanguage !== "italian") return;
    const id = selected.id;
    const controller = new AbortController();
    fetch(`${getTmdb()}/tv/${id}/translations?api_key=${TMDB_KEY}`, { signal: controller.signal })
      .then(async (response) => response.ok ? response.json() : null)
      .then((data) => {
        if (controller.signal.aborted) return;
        const italian = data?.translations?.find((item: { iso_639_1: string }) => item.iso_639_1 === "it");
        setLocalizedTitle({ id, title: typeof italian?.data?.name === "string" ? italian.data.name.trim() : "" });
      }).catch(() => {});
    return () => controller.abort();
  }, [selected?.id, titleLanguage]);
  const [selectedActor, setSelectedActor] = useState<ActorSheet | null>(null);
  const [actorWorkFilter, setActorWorkFilter] = useState("all");
  const [lastActor, setLastActor] = useState<ActorSheet | null>(null);
  const [showImport, setShowImport] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [bulkText, setBulkText] = useState("");

  const [user, setUser] = useState<UserAcc | null>(() => JSON.parse(localStorage.getItem("sakura_user_acc") || "null"));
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
  const isDeletingAccount = useRef(false);
  const profileSyncInFlight = useRef<Promise<void> | null>(null);
  const [profileReady, setProfileReady] = useState(!user);
  const [lastProfileSync, setLastProfileSync] = useState<{ uid: string; time: number }>();
  const [profileSyncState, setProfileSyncState] = useState<{ uid: string; status: "loading" | "saving" | "load-error" | "save-error" | "ready" }>();
  const [profileSyncRetry, setProfileSyncRetry] = useState(0);
  const [online, setOnline] = useState(() => navigator.onLine);
  useEffect(() => {
    const reconnect = () => { setOnline(true); setProfileSyncRetry((count) => count + 1); };
    const disconnect = () => setOnline(false);
    window.addEventListener("online", reconnect);
    window.addEventListener("offline", disconnect);
    return () => {
      window.removeEventListener("online", reconnect);
      window.removeEventListener("offline", disconnect);
    };
  }, []);
const loadedProfileUid = useRef<string | null>(null);
  const dbFetch = async (path: string, options: RequestInit = {}) => {
  if (!user) {
    throw new Error("Devi accedere per eseguire questa operazione.");
  }

  let token = user.token;
  let currentUser = user;

  // Rinnova l'ID token quando sta per scadere.
  if (!user.refreshToken || Date.now() >= user.expiresAt - 60_000) {
    if (!user.refreshToken) {
      throw new Error("Sessione scaduta: esegui nuovamente l'accesso.");
    }

    const refreshResponse = await fetch(
      "https://securetoken.googleapis.com/v1/token?key=" + FB_KEY,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded"
        },
        body: new URLSearchParams({
          grant_type: "refresh_token",
          refresh_token: user.refreshToken
        })
      }
    );

    const refreshed = await refreshResponse.json();

    if (!refreshResponse.ok || !refreshed.id_token) {
      throw new Error("Impossibile rinnovare la sessione Firebase.");
    }

    currentUser = {
      ...user,
      token: refreshed.id_token,
      refreshToken: refreshed.refresh_token || user.refreshToken,
      expiresAt: Date.now() + Number(refreshed.expires_in) * 1000
    };

    setUser(currentUser);
    localStorage.setItem("sakura_user_acc", JSON.stringify(currentUser));
    token = currentUser.token;
  }

  const separator = path.includes("?") ? "&" : "?";
  const url = getChatDb() + path + separator + "auth=" + encodeURIComponent(token);

  return fetch(url, options);
};
  const [avatar, setAvatar] = useState<string>(() => localStorage.getItem("sakura_avatar") || "");
  const [cover, setCover] = useState<string>(() => localStorage.getItem("sakura_cover") || "");
  const [coverPos, setCoverPos] = useState<string>(() => localStorage.getItem("sakura_cover_pos") || "50%");
  const [myStory, setMyStory] = useState<StoryItem | null>(() => {
    const s = JSON.parse(localStorage.getItem("sakura_my_story") || "null");
    if (s && Date.now() - s.createdAt < 86400000) return s;
    return null;
  });
  const [showStoryCreator, setShowStoryCreator] = useState(false);
  const [storyDramaId, setStoryDramaId] = useState<number>(0);
  const [storyCaption, setStoryCaption] = useState("");
  const [storyCustomImg, setStoryCustomImg] = useState("");
  const [viewingStory, setViewingStory] = useState<{ uid: string; nick: string; avatar?: string; story: StoryItem; lastSent?: string } | null>(null);

  const [authMode, setAuthMode] = useState<"login" | "signup">("signup");
  const [authEmail, setAuthEmail] = useState("");
  const [authPass, setAuthPass] = useState("");
  const [showPass, setShowPass] = useState(false);
  
  const [authNick, setAuthNick] = useState("");
  const [authMsg, setAuthMsg] = useState("");

  const [chatMsgs, setChatMsgs] = useState<ChatMsg[]>([]);
  const [chatUser, setChatUser] = useState(() => localStorage.getItem("sakura_chat_user") || "");
  const [chatText, setChatText] = useState("");
  const discussionSession = useRef(0);
  const sendingDiscussionSession = useRef<number | null>(null);
  const [sendingChat, setSendingChat] = useState(false);
  const [chatEp, setChatEp] = useState("Generale");
  const [chatSpoiler, setChatSpoiler] = useState(false);
  const [revealedIds, setRevealedIds] = useState<string[]>([]);
  const spoilerPreferenceKey = `sakura:spoiler-protection:${user?.uid || "guest"}`;
  const [spoilerPreference, setSpoilerPreference] = useState<{ key: string; strict: boolean }>();
  const strictSpoilers = spoilerPreference?.key === spoilerPreferenceKey ? spoilerPreference.strict :
    localStorage.getItem(spoilerPreferenceKey) === "strict";

  const [listStyle, setListStyle] = useState<ListStyle>({});
  const [folders, setFolders] = useState<string[]>(() => JSON.parse(localStorage.getItem("sakura_v3_folders") || '["Top Drama","BL"]'));
  
     const [activeFolder, setActiveFolder] = useState("");
  
  
  const [listSearch, setListSearch] = useState("");
  const [newFolder, setNewFolder] = useState("");
  const [editLists, setEditLists] = useState(false);
  const [myDramas, setMyDramas] = useState<Drama[]>(() => JSON.parse(localStorage.getItem("sakura_v3_dramas") || "[]"));
  const [watchedFilms, setWatchedFilms] = useState<Record<number, string>>({});
  const [tracker, setTracker] = useState<Record<number, Prog>>(() => JSON.parse(localStorage.getItem("sakura_v3_prog") || "{}"));

  const [followingUids, setFollowingUids] = useState<string[]>(() => JSON.parse(localStorage.getItem("sakura_following") || "[]"));
  const [secretFolders, setSecretFolders] = useState<string[]>(() => JSON.parse(localStorage.getItem("sakura_secret_folders") || "[]"));
  const [communityView, setCommunityView] = useState<"feed" | "stories" | "messages" | "fans">("feed");
  const [fanQuery, setFanQuery] = useState("");
  const [clubFilter, setClubFilter] = useState("");
  const [savedFeed, setSavedFeed] = useState(false);
  const [reportTarget, setReportTarget] = useState<ReportTarget>();
  const [postMenu, setPostMenu] = useState<string | null>(null);
  const [communityNotice, setCommunityNotice] = useState("");
  const [communityPreferences, setCommunityPreferences] = useState<{ uid: string; saved: string[]; hidden: string[]; seen: string[] } | null>(null);
  const preferenceUid = user?.uid || "";
  const preferences = communityPreferences?.uid === preferenceUid ? communityPreferences : {
    uid: preferenceUid,
    saved: readCommunityPreference(`sakura:community:${preferenceUid}:saved`),
    hidden: readCommunityPreference(`sakura:community:${preferenceUid}:hidden`),
    seen: readCommunityPreference(`sakura:community:${preferenceUid}:seen`),
  };
  const [readReplies, setReadReplies] = useState<{ uid: string; ids: string[] }>();
  const [communityReplyTarget, setCommunityReplyTarget] = useState<Record<string, string>>({});
  const replyReadKey = `sakura:community:${preferenceUid}:read-replies`;
  const replyReadIds = readReplies?.uid === preferenceUid ? readReplies.ids : readCommunityPreference(replyReadKey);
  const communityFetch = useRef<AbortController | null>(null);
  const sharedPost = useRef(new URLSearchParams(location.search).get("post"));

  function toggleCommunityPreference(field: "saved" | "hidden" | "seen", value: string) {
    if (!preferenceUid) return;
    const entries = preferences[field];
    const next = entries.includes(value) ? entries.filter((entry) => entry !== value) : [...entries, value];
    try {
      localStorage.setItem(`sakura:community:${preferenceUid}:${field}`, JSON.stringify(field === "seen" ? next.slice(-200) : next));
    } catch {
      setCommunityNotice("Impossibile salvare la modifica su questo dispositivo.");
      return;
    }
    setCommunityPreferences({ ...preferences, [field]: next });
  }

  const [openCommunityComments, setOpenCommunityComments] = useState<string | null>(null);
  const communityHeader = useRef<HTMLHeadingElement>(null);
  const [communityUsers, setCommunityUsers] = useState<any[]>([]);
  const [communityPosts, setCommunityPosts] = useState<CommunityPost[]>([]);
  const [communityFeedStatus, setCommunityFeedStatus] = useState<"loading" | "ready" | "error">("loading");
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


const [communityPostText, setCommunityPostText] = useState("");
const [composerOpen, setComposerOpen] = useState(false);
const [clubDraft, setClubDraft] = useState("");
const [pollDraft, setPollDraft] = useState<string>();
const [reviewDraft, setReviewDraft] = useState<Pick<Drama, "id" | "title">>();
const [postDramaId, setPostDramaId] = useState("");
const postInput = useRef<HTMLTextAreaElement>(null);

useEffect(() => {
  if (composerOpen) postInput.current?.focus();
}, [composerOpen]);
const [communityPostImage, setCommunityPostImage] = useState("");
const [communityPostLoading, setCommunityPostLoading] = useState(false);
  const [communityPostSpoiler, setCommunityPostSpoiler] = useState(false);
const [communityPostSpoilerEpisode, setCommunityPostSpoilerEpisode] = useState("");
const [revealedCommunityPostIds, setRevealedCommunityPostIds] = useState<string[]>([]);
const [communityCommentDrafts, setCommunityCommentDrafts] = useState<Record<string, string>>({});
  const [viewingProfile, setViewingProfile] = useState<any | null>(null);
  const [isPrivateProfile, setIsPrivateProfile] = useState<boolean>(() => localStorage.getItem("sakura_private_profile") === "1");
  const [myFollowers, setMyFollowers] = useState<any[]>([]);
    const [followBoxTab, setFollowBoxTab] = useState<"followers" | "following" | null>(null);
  
  const [installedHere, setInstalledHere] = useState(false);
  const [standalone, setStandalone] = useState(() => window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true);
  const [installPrompt, setInstallPrompt] = useState<InstallPrompt | null>(null);
  const [showInstallHelp, setShowInstallHelp] = useState(false);
  const [returningVisitor] = useState(() => localStorage.getItem("sakura:home-visited") === "yes");
  const [dismissInstallCard, setDismissInstallCard] = useState(false);
  const appleMobile = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const canInstallApp = !standalone && !installedHere && Boolean(installPrompt || appleMobile);

  useEffect(() => {
    if (nav === "Home" && user?.uid) localStorage.setItem("sakura:home-visited", "yes");
  }, [nav, user?.uid]);

const [activePrivateConversation, setActivePrivateConversation] = useState<string | null>(null);
  const hiddenChats = useRef<Record<string, number>>({});
  useEffect(() => { hiddenChats.current = {}; }, [user?.uid]);
  const [privateInbox, setPrivateInbox] = useState<PrivateInboxItem[]>([]);
const [privateInboxLoading, setPrivateInboxLoading] = useState(false);
const [privateMessages, setPrivateMessages] = useState<PrivateMessage[]>([]);
const [privateMessageText, setPrivateMessageText] = useState("");
const [privateChatLoading, setPrivateChatLoading] = useState(false);
const [privateChatTarget, setPrivateChatTarget] = useState<any | null>(null);
   const [introMusicEnabled, setIntroMusicEnabled] = useState(() => localStorage.getItem("sakura_intro_music") !== "off");
  const introAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const display = window.matchMedia("(display-mode: standalone)");
    const updateDisplay = () => setStandalone(display.matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true);
    const handler = (event: Event) => {
      event.preventDefault();
      setInstalledHere(false);
      setInstallPrompt(event as InstallPrompt);
    };
    const installed = () => {
      setInstalledHere(true);
      setInstallPrompt(null);
      setShowInstallHelp(false);
    };
    display.addEventListener("change", updateDisplay);
    window.addEventListener("beforeinstallprompt", handler);
    window.addEventListener("appinstalled", installed);
    return () => {
      display.removeEventListener("change", updateDisplay);
      window.removeEventListener("beforeinstallprompt", handler);
      window.removeEventListener("appinstalled", installed);
    };
  }, []);

  const installApp = async () => {
    if (!installPrompt) {
      if (appleMobile) setShowInstallHelp(true);
      return;
    }
    const prompt = installPrompt;
    setInstallPrompt(null);
    try {
      await prompt.prompt();
      if ((await prompt.userChoice).outcome === "accepted") {
        setInstalledHere(true);
        setShowInstallHelp(false);
      }
    } catch {
      setShowInstallHelp(true);
    }
  };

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
  
  
  

  useEffect(() => { localStorage.setItem("sakura_v3_folders", JSON.stringify(folders)); }, [folders]);
  useEffect(() => { localStorage.setItem("sakura_v3_dramas", JSON.stringify(myDramas)); }, [myDramas]);
  useEffect(() => { localStorage.setItem("sakura_v3_prog", JSON.stringify(tracker)); }, [tracker]);
  useEffect(() => { localStorage.setItem("sakura_avatar", avatar); }, [avatar]);
  useEffect(() => { localStorage.setItem("sakura_cover", cover); }, [cover]);
  useEffect(() => { localStorage.setItem("sakura_my_story", JSON.stringify(myStory)); }, [myStory]);
  useEffect(() => { localStorage.setItem("sakura_following", JSON.stringify(followingUids)); }, [followingUids]);
  useEffect(() => { localStorage.setItem("sakura_secret_folders", JSON.stringify(secretFolders)); }, [secretFolders]);
  useEffect(() => { localStorage.setItem("sakura_private_profile", isPrivateProfile ? "1" : "0"); }, [isPrivateProfile]);


useEffect(() => {
  if (!user) {
    loadedProfileUid.current = null;
    setProfileReady(true);
    return;
  }

  if (!online || loadedProfileUid.current === user.uid) return;

  let cancelled = false;
  setProfileReady(false);
  setProfileSyncState({ uid: user.uid, status: "loading" });

  const loadInitialProfile = async () => {
    try {
      let response = await dbFetch(
        "/privateProfiles/" + user.uid + ".json"
      );

      if (!response.ok) {
        throw new Error("Caricamento profilo privato non riuscito.");
      }

      let cloud = await response.json();

      if (!cloud) {
        response = await dbFetch(
          "/users/" + user.uid + ".json"
        );

        if (!response.ok) {
          throw new Error("Recupero vecchio profilo non riuscito.");
        }

        cloud = await response.json();
      }

      if (cancelled) return;

      setAvatar(cloud?.avatar || "");
      setCover(cloud?.cover || "");
      setMyStory(
        cloud?.myStory &&
        Date.now() - cloud.myStory.createdAt < 86400000
          ? cloud.myStory
          : null
      );
      setMyDramas(cloud?.myDramas || []);
      setWatchedFilms(cloud?.watchedFilms || {});
      setTracker(cloud?.tracker || {});
      setListStyle(cloud?.listStyle || {});
      setFolders(cloud?.folders || ["Top Drama", "BL"]);
      setSecretFolders(cloud?.secretFolders || []);
      setFollowingUids(cloud?.followingUids || []);
      setIsPrivateProfile(
        typeof cloud?.isPrivate === "boolean"
          ? cloud.isPrivate
          : false
      );

      loadedProfileUid.current = user.uid;
      setProfileReady(true);
      setProfileSyncState({ uid: user.uid, status: "ready" });
    } catch (error) {
      if (!cancelled) setProfileSyncState({ uid: user.uid, status: "load-error" });
      console.error("Errore caricamento profilo iniziale:", error);
    }
  };

  loadInitialProfile();

  return () => {
    cancelled = true;
  };
}, [user, online, profileSyncRetry]);
  

useEffect(() => {
  if (!user || !online || !profileReady || loadedProfileUid.current !== user.uid || isDeletingAccount.current) return;
  setProfileSyncState({ uid: user.uid, status: "saving" });

  let superseded = false;
  const t = window.setTimeout(async () => {
    try {
      // Avoid letting a slow, older whole-profile write overwrite a newer update.
      await profileSyncInFlight.current?.catch(() => {});
      if (superseded || isDeletingAccount.current) return;
      const publicDramas = isPrivateProfile
        ? []
        : myDramas.filter((drama) => {
            const progress = tracker[drama.id];
            const dramaFolders = progress?.folders || [];

            return !(
              dramaFolders.length > 0 &&
              dramaFolders.every((folder) =>
                secretFolders.includes(folder)
              )
            );
          });

      const activeStory =
        !isPrivateProfile &&
        myStory &&
        Date.now() - myStory.createdAt < 86400000
          ? myStory
          : null;

      const publicProfile = {
        uid: user.uid,
        nick: user.nick,
        avatar,
        cover,
        isPrivate: isPrivateProfile,
        myStory: activeStory,
        myDramas: publicDramas
      };

      const privateProfile = {
        uid: user.uid,
        nick: user.nick,
        avatar,
        cover,
        myStory,
        myDramas,
        watchedFilms,
        tracker,
        folders,
        listStyle,
        secretFolders,
        followingUids,
        isPrivate: isPrivateProfile
      };

      

const syncTask = (async () => {
  let publicResponse: Response;
  let privateResponse: Response;

  if (isPrivateProfile) {
    publicResponse = await dbFetch(
      "/publicDirectory/" + user.uid + ".json",
      { method: "DELETE" }
    );

    if (!publicResponse.ok) {
      throw new Error("Rimozione dal catalogo pubblico non riuscita.");
    }

    privateResponse = await dbFetch(
      "/privateProfiles/" + user.uid + ".json",
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(privateProfile)
      }
    );
  } else {
    privateResponse = await dbFetch(
      "/privateProfiles/" + user.uid + ".json",
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(privateProfile)
      }
    );

    if (!privateResponse.ok) {
      throw new Error("Salvataggio del profilo privato non riuscito.");
    }

    publicResponse = await dbFetch(
      "/publicDirectory/" + user.uid + ".json",
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(publicProfile)
      }
    );
  }

  if (!publicResponse.ok || !privateResponse.ok) {
    throw new Error("Salvataggio dei profili non riuscito.");
  }
})();
      
      
  

profileSyncInFlight.current = syncTask;

try {
  await syncTask;
  if (!superseded) {
    const time = Date.now();
    setLastProfileSync({ uid: user.uid, time });
    setProfileSyncState({ uid: user.uid, status: "ready" });
    try { localStorage.setItem(`sakura:profile-sync:${user.uid}`, String(time)); } catch {}
  }
} finally {
  if (profileSyncInFlight.current === syncTask) {
    profileSyncInFlight.current = null;
  }
}
           } catch (error) {
        if (!superseded) setProfileSyncState({ uid: user.uid, status: "save-error" });
        console.error("Errore sincronizzazione profilo:", error);
    }
    
  }, 1000);

  return () => {
    superseded = true;
    window.clearTimeout(t);
  };
}, [
  myDramas,
  watchedFilms,
  tracker,
  folders,
  listStyle,
  secretFolders,
  followingUids,
  isPrivateProfile,
  avatar,
  cover,
  myStory,
      user,
    profileReady, online, profileSyncRetry
]);
  
  
  

  
useEffect(() => {
  if (!user) {
    setMyFollowers([]);
    return;
  }

  const loadFollowers = async () => {
    try {
      const response = await dbFetch(
        "/followers/" + user.uid + ".json"
      );

      if (!response.ok) {
        throw new Error("Lettura follower non riuscita.");
      }

      const data = await response.json();

      if (data) {
        setMyFollowers(
          Object.keys(data).map((k) => ({
            uid: k,
            ...data[k]
          }))
        );
      } else {
        setMyFollowers([]);
      }
    } catch (error) {
      console.error("Errore caricamento follower:", error);
      setMyFollowers([]);
    }
  };

  loadFollowers();
}, [user]);
  

  const resizeImage = (file: File, w: number, h: number, cb: (url: string) => void) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = w; canvas.height = h;
        canvas.getContext("2d")?.drawImage(img, 0, 0, w, h);
        cb(canvas.toDataURL("image/jpeg", 0.75));
      };
      img.src = ev.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleAvatarUpload = (e: any) => { const f = e.target.files?.[0]; if (f) resizeImage(f, 120, 120, setAvatar); };
  const handleStoryPhotoUpload = (e: any) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const maxW = 540;
        const scale = Math.min(1, maxW / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
        setStoryCustomImg(canvas.toDataURL("image/jpeg", 0.8));
      };
      img.src = ev.target?.result as string;
    };
    reader.readAsDataURL(f);
  };
  const handleCoverUpload = (e: any) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const maxW = 800;
        const scale = Math.min(1, maxW / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
        setCover(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.src = ev.target?.result as string;
    };
    reader.readAsDataURL(f);
  };

  const handleResetPassword = async () => {
    if (!authEmail.trim()) {
      setAuthMsg("Scrivi prima la tua email nel campo sopra per ricevere il link di recupero.");
      return;
    }
    setAuthMsg("Invio email di recupero...");
    try {
      const res = await fetch(getAuthApi() + "/accounts:sendOobCode?key=" + FB_KEY, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestType: "PASSWORD_RESET", email: authEmail.trim() })
      });
      const data = await res.json();
      if (data.error) setAuthMsg("Errore: controlla che l'email sia corretta.");
      else setAuthMsg("Email inviata! Controlla la posta (anche Spam) per reimpostare la password.");
    } catch { setAuthMsg("Errore di rete durante l'invio."); }
  };

  const handleAuth = async () => {
    if (!authEmail.trim() || authPass.length < 6) {
      setAuthMsg("Inserisci un'email valida e una password di almeno 6 caratteri.");
      return;
    }
    setAuthMsg("Connessione...");
    const endpoint = authMode === "signup" ? "/accounts:signUp?key=" : "/accounts:signInWithPassword?key=";
    try {
      const res = await fetch(getAuthApi() + endpoint + FB_KEY, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: authEmail.trim(), password: authPass, returnSecureToken: true })
      });
      const data = await res.json();
      if (data.error) {
        const code = data.error.message || "";
        if (code.includes("EMAIL_EXISTS")) setAuthMsg("Email già registrata: passa ad Accedi.");
        else if (code.includes("INVALID_LOGIN") || code.includes("EMAIL_NOT_FOUND") || code.includes("INVALID_PASSWORD")) setAuthMsg("Email o password errati.");
        else setAuthMsg("Errore: " + code);
        return;
      }
      const nick = authNick.trim() || chatUser.trim() || authEmail.split("@")[0];
      const acc: UserAcc = {
  uid: data.localId,
  email: data.email,
  nick,
  avatar,
  token: data.idToken,
  refreshToken: data.refreshToken,
  expiresAt: Date.now() + Number(data.expiresIn || 3600) * 1000
};
      
if (authMode === "login") {
  let cloudRes = await fetch(
    getChatDb() +
      "/privateProfiles/" +
      acc.uid +
      ".json?auth=" +
      encodeURIComponent(acc.token)
  );

  if (!cloudRes.ok) {
    throw new Error("Caricamento profilo privato non riuscito.");
  }

  let cloud = await cloudRes.json();

  // Recupera i dati dal vecchio percorso se il nuovo profilo
  // privato non è ancora stato creato.
  if (!cloud) {
    const legacyRes = await fetch(
      getChatDb() +
        "/users/" +
        acc.uid +
        ".json?auth=" +
        encodeURIComponent(acc.token)
    );

    if (!legacyRes.ok) {
      throw new Error("Recupero vecchio profilo non riuscito.");
    }

    cloud = await legacyRes.json();
  }

  if (cloud) {
    if (cloud.nick) acc.nick = cloud.nick;
    if (cloud.avatar) setAvatar(cloud.avatar);
    if (cloud.cover) setCover(cloud.cover);

    if (
      cloud.myStory &&
      Date.now() - cloud.myStory.createdAt < 86400000
    ) {
      setMyStory(cloud.myStory);
    }

    if (cloud.myDramas) setMyDramas(cloud.myDramas);
    setWatchedFilms(cloud.watchedFilms || {});
    if (cloud.tracker) setTracker(cloud.tracker);
    setListStyle(cloud.listStyle || {});
    if (cloud.folders) setFolders(cloud.folders);
    if (cloud.secretFolders) setSecretFolders(cloud.secretFolders);
    if (cloud.followingUids) setFollowingUids(cloud.followingUids);

    if (typeof cloud.isPrivate === "boolean") {
      setIsPrivateProfile(cloud.isPrivate);
    }
  }
}
      
      setUser(acc);
      setChatUser(acc.nick);
      localStorage.setItem("sakura_user_acc", JSON.stringify(acc));
      localStorage.setItem("sakura_chat_user", acc.nick);
      setAuthEmail(""); setAuthPass(""); setAuthMsg("");
    } catch { setAuthMsg("Errore di rete durante l'accesso."); }
  };

  
const logoutUser = () => {
  setUser(null);

  // Azzera i dati del profilo.
  setAvatar("");
  setCover("");
  setCoverPos("50%");
  setMyStory(null);
  setMyDramas([]);
  setWatchedFilms({});
  setPostDramaId("");
  setReviewDraft(undefined);
  setPollDraft(undefined);
  setClubDraft("");
  setClubFilter("");
  setComposerOpen(false);
  setTracker({});
  setListStyle({});
  setFolders(["Top Drama", "BL"]);
  setSecretFolders([]);
  setFollowingUids([]);
  setIsPrivateProfile(false);

  // Azzera i dati della community e della chat.
  setChatUser("");
  setChatMsgs([]);
  setMyFollowers([]);
  setCommunityUsers([]);
  setViewingProfile(null);
  setViewingStory(null);

  // Rimuove la sessione e i dati locali del profilo.
  [
    "sakura_user_acc",
    "sakura_chat_user",
    "sakura_avatar",
    "sakura_cover",
    "sakura_my_story",
    "sakura_v3_folders",
    "sakura_v3_dramas",
    "sakura_v3_prog",
    "sakura_following",
    "sakura_secret_folders",
    "sakura_private_profile"
  ].forEach((key) => localStorage.removeItem(key));
};
  

  


const deleteAccount = async () => {
  if (!user) return;

  if (!await confirmAction("Vuoi eliminare il tuo account Firebase e tutti i dati cloud associati?")) {
    return;
  }
  isDeletingAccount.current = true;
  

  const paths = [
  "/publicProfiles/" + user.uid + ".json",
  "/publicDirectory/" + user.uid + ".json",
  "/privateProfiles/" + user.uid + ".json",
  "/users/" + user.uid + ".json"
];

  const backups: Record<string, any> = {};
  const deletedPaths: string[] = [];

  try {
    if (profileSyncInFlight.current) {
  await profileSyncInFlight.current;
    }
    // 1. Salva una copia dei dati prima di eliminarli.
    for (const path of paths) {
      const response = await dbFetch(path);

      if (!response.ok) {
        throw new Error("Impossibile recuperare i dati cloud.");
      }

      backups[path] = await response.json();
    }

    // 2. Elimina i profili nuovi e il vecchio profilo eventualmente presente.
    for (const path of paths) {
      const response = await dbFetch(path, {
        method: "DELETE"
      });

      if (!response.ok) {
        throw new Error("Eliminazione dei dati cloud non riuscita.");
      }

      deletedPaths.push(path);
    }

    // 3. Elimina l'account Firebase Auth.
    const savedUser = JSON.parse(
      localStorage.getItem("sakura_user_acc") || "null"
    );

    const authResponse = await fetch(
      getAuthApi() + "/accounts:delete?key=" + FB_KEY,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idToken: savedUser?.token || user.token
        })
      }
    );

    if (!authResponse.ok) {
      throw new Error("Eliminazione account Firebase non riuscita.");
    }

    logoutUser();
    alert("Account Firebase e dati cloud eliminati.");
  } catch (error) {
    console.error("Errore eliminazione account:", error);

    // 4. Se l'eliminazione non è riuscita, prova a ripristinare i dati.
    let restoreFailed = false;

    for (const path of [...deletedPaths].reverse()) {
      if (backups[path] === null || backups[path] === undefined) {
        continue;
      }

      try {
        const response = await dbFetch(path, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(backups[path])
        });

        if (!response.ok) {
          restoreFailed = true;
        }
      } catch (restoreError) {
        console.error("Errore ripristino:", restoreError);
        restoreFailed = true;
      }
    }
    isDeletingAccount.current = false;
    
    if (restoreFailed) {
      alert("Eliminazione non completata. Attenzione: alcuni dati cloud potrebbero non essere stati ripristinati.");
    } else {
      alert("Eliminazione account non completata. I dati cloud eliminati sono stati ripristinati, ove presenti.");
    }
  }
};
  
  
  
  
 



const openPrivateChat = async (target: any) => {
  if (!user || !target?.uid || target.uid === user.uid || preferences.hidden.includes(target.uid)) return;

  const participants = [user.uid, target.uid].sort();
  const conversationId = participants.join("__");

  setPrivateChatLoading(true);

  try {
    const response = await dbFetch(
      `/privateMessages/${conversationId}.json`
    );

    if (!response.ok) {
      throw new Error("Impossibile caricare la conversazione.");
    }

    const indexBeforeOpen = await dbFetch(`/userPrivateConversations/${user.uid}/${conversationId}.json`);
    if (!indexBeforeOpen.ok) throw new Error("Impossibile leggere l’indice personale.");
    const ownIndex: PrivateInboxItem | null = await indexBeforeOpen.json();
    const hiddenAt = Math.max(ownIndex?.hiddenAt || 0, hiddenChats.current[conversationId] || 0);

    let conversation = await response.json();

    if (!conversation) {
      conversation = {
        id: conversationId,
        participant1: participants[0],
        participant2: participants[1],
        messages: {},
        updatedAt: Date.now()
      };

      const createResponse = await dbFetch(
        `/privateMessages/${conversationId}.json`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(conversation)
        }
      );

      if (!createResponse.ok) {
        throw new Error("Creazione della chat non riuscita.");
      }
    }

    const myIndex = {
      conversationId,
      otherUid: target.uid,
      otherNick: target.nick || "Utente",
      otherAvatar: target.avatar || "",
      lastReadAt: Date.now()
    };

    const otherIndex = {
      conversationId,
      otherUid: user.uid,
      otherNick: user.nick || "Utente",
      otherAvatar: user.avatar || avatar || ""
    };

    const [myIndexResponse, otherIndexResponse] = await Promise.all([
      dbFetch(
        `/userPrivateConversations/${user.uid}/${conversationId}.json`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(myIndex)
        }
      ),
      dbFetch(
        `/userPrivateConversations/${target.uid}/${conversationId}.json`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(otherIndex)
        }
      )
    ]);

    if (!myIndexResponse.ok || !otherIndexResponse.ok) {
      throw new Error("Registrazione della conversazione non riuscita.");
    }

    const messages = Object.values(
      conversation.messages || {}
    ) as PrivateMessage[];

    setPrivateChatTarget(target);
    setActivePrivateConversation(conversationId);
    setPrivateMessages(messages.filter((message) => message.time > hiddenAt).sort((a, b) => a.time - b.time));

  } catch (error) {
    console.error(error);
    alert("Non riesco ad aprire la chat privata.");
  } finally {
    setPrivateChatLoading(false);
  }
};
  

const closePrivateChat = () => {
  setActivePrivateConversation(null);
  setPrivateChatTarget(null);
  setPrivateMessages([]);
  setPrivateMessageText("");
};

const removePrivateChat = async (conversationId: string) => {
  if (!user || !await confirmAction("Eliminare questa chat dal tuo elenco e nascondere la cronologia per te?")) return;
  const hiddenAt = Date.now();
  try {
    const response = await dbFetch(`/userPrivateConversations/${user.uid}/${conversationId}.json`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ hiddenAt }),
    });
    if (!response.ok) throw new Error("Impossibile eliminare la chat.");
    hiddenChats.current[conversationId] = hiddenAt;
    setPrivateInbox((current) => current.filter((item) => item.conversationId !== conversationId));
    if (activePrivateConversation === conversationId) closePrivateChat();
  } catch {
    alert("Impossibile eliminare la chat. Riprova.");
  }
};

 const loadPrivateInbox = async () => {
  if (!user) {
    setPrivateInbox([]);
    return;
  }

  setPrivateInboxLoading(true);

  try {
    const response = await dbFetch(
      `/userPrivateConversations/${user.uid}.json`
    );

    if (!response.ok) {
      throw new Error("Impossibile caricare i messaggi.");
    }

    const data = await response.json();
    const items = Object.values(data || {}) as PrivateInboxItem[];

    const updatedItems = await Promise.all(
      items.map(async (item) => {
        const chatResponse = await dbFetch(
          `/privateMessages/${item.conversationId}.json`
        );

        const hiddenAt = Math.max(item.hiddenAt || 0, hiddenChats.current[item.conversationId] || 0);
        if (!chatResponse.ok) return hiddenAt ? null : { ...item, unreadCount: 0 };

        const chat = await chatResponse.json();
        const messages = Object.values(chat?.messages || {}) as PrivateMessage[];
        const visible = messages.filter((message) => message.time > hiddenAt);
        if (hiddenAt && !visible.length) return null;
        const lastVisible = visible.reduce<PrivateMessage | undefined>((latest, message) => !latest || latest.time < message.time ? message : latest, undefined);
        const unreadCount = visible.filter((message) =>
          message.uid !== user.uid && message.time > (item.lastReadAt || 0)
        ).length;
        return { ...item, preview: lastVisible?.text, previewTime: lastVisible?.time, unreadCount };
      })
    );

    setPrivateInbox(updatedItems.filter((item) => item &&
      (!hiddenChats.current[item.conversationId] || (item.hiddenAt || 0) >= hiddenChats.current[item.conversationId])
    ).filter((item): item is NonNullable<typeof item> => item !== null));
  } catch (error) {
    console.error(error);
    
  } finally {
    setPrivateInboxLoading(false);
  }
};
useEffect(() => {
  if (nav !== "Community" || !user) return;

  loadPrivateInbox();

  const timer = window.setInterval(() => {
    loadPrivateInbox();
  }, 10000);

  return () => window.clearInterval(timer);
}, [nav, user]);
 const sendPrivateMessage = async () => {
  if (!user || !activePrivateConversation || !privateMessageText.trim()) return;

  const text = privateMessageText.trim();

  setPrivateChatLoading(true);

  try {
    const message: PrivateMessage = {
      id: "",
      uid: user.uid,
      user: user.nick,
      avatar: user.avatar || avatar || "",
      text,
      time: Date.now()
    };

    const response = await dbFetch(
      `/privateMessages/${activePrivateConversation}/messages.json`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(message)
      }
    );

    if (!response.ok) {
      throw new Error("Invio del messaggio non riuscito.");
    }

    const result = await response.json();
    const savedMessage = { ...message, id: result.name };

    setPrivateMessages((old) => [...old, savedMessage]);
    setPrivateMessageText("");
  } catch (error) {
    console.error(error);
    alert("Non è stato possibile inviare il messaggio.");
  } finally {
    setPrivateChatLoading(false);
  }
}; 
  const loadCommunity = async () => {
    if (!user) {
      setCommunityUsers([]);
      return;
    }

    try {
      const [dirRes, profRes] = await Promise.all([
        dbFetch('/publicDirectory.json'),
        dbFetch('/publicProfiles.json')
      ]);

      const dirData = dirRes.ok ? await dirRes.json() : null;
      const profData = profRes.ok ? await profRes.json() : null;

      const merged: Record<string, any> = {};
      if (profData && typeof profData === "object") {
        Object.entries(profData).forEach(([k, v]) => {
          if (v && typeof v === "object") merged[k] = { ...v, uid: k };
        });
      }
      if (dirData && typeof dirData === "object") {
        Object.entries(dirData).forEach(([k, v]) => {
          if (v && typeof v === "object") merged[k] = { ...merged[k], ...v, uid: k };
        });
      }

      const list = Object.values(merged)
        .filter((u: any) => u && u.uid && u.uid !== user.uid && u.isPrivate !== true);
      setCommunityUsers(list);
    } catch (error) {
      console.error("Errore caricamento community:", error);
      setCommunityUsers([]);
    }
    
  };
  
const loadCommunityPosts = async (background = false) => {
  if (!user) {
    setCommunityPosts([]);
    return;
  }

  communityFetch.current?.abort();
  const controller = new AbortController();
  communityFetch.current = controller;
  if (!background) setCommunityFeedStatus("loading");
  try {
    const response = await dbFetch("/communityPosts.json", { signal: controller.signal });
    if (!response.ok) throw new Error("Caricamento non riuscito.");

    const data = await response.json();

    const posts: CommunityPost[] = Object.entries(data || {}).map(
      ([id, value]: [string, any]) => ({
        ...value,
        id,
        likes: value?.likes || {},
        comments: Object.entries(value?.comments || {}).reduce(
          (acc: Record<string, CommunityComment>, [commentId, comment]: [string, any]) => {
            acc[commentId] = { ...comment, id: commentId };
            return acc;
          },
          {}
        )
      })
    );

    if (controller.signal.aborted) return;
    posts.sort((a, b) => b.createdAt - a.createdAt);
    setCommunityPosts(posts);
    setCommunityFeedStatus("ready");
  } catch (error) {
    if (controller.signal.aborted) return;
    console.error("Errore caricamento post:", error);
    setCommunityFeedStatus((current) => background && current === "ready" ? current : "error");
  }
};

const handleCommunityPostImage = (event: any) => {
  const file = event.target.files?.[0] as File | undefined;
  if (!file) return;

  if (!file.type.startsWith("image/")) {
    alert("Scegli un'immagine.");
    return;
  }

  const reader = new FileReader();

  reader.onload = () => {
    const image = new Image();

    image.onload = () => {
      const scale = Math.min(1, 1000 / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");

      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));

      canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
      setCommunityPostImage(canvas.toDataURL("image/jpeg", 0.72));
    };

    image.onerror = () => alert("Impossibile leggere l'immagine.");
    image.src = String(reader.result || "");
  };

  reader.readAsDataURL(file);
  event.target.value = "";
};

const publishCommunityPost = async () => {
  if (!user) return;

  const text = communityPostText.trim();
  const options = pollDraft === undefined || reviewDraft ? undefined : pollOptions(pollDraft);
  if (options && (!text || options.length < 2 || options.length > 4 ||
    options.some((option) => option.length > 100) || new Set(options.map((option) => option.toLocaleLowerCase("it"))).size !== options.length)) {
    setCommunityNotice("Scrivi la domanda e inserisci da 2 a 4 opzioni diverse, di massimo 100 caratteri ciascuna.");
    return;
  }
  const linkedDrama = reviewDraft || shareablePostDramas.find(({ id }) => String(id) === postDramaId);

  if (!text && (reviewDraft || !communityPostImage)) {
    alert("Scrivi qualcosa o aggiungi una foto.");
    return;
  }

  if (text.length > 1000) {
    alert("Il testo può contenere al massimo 1000 caratteri.");
    return;
  }

  setCommunityPostLoading(true);

  try {
    const post = {
  authorUid: user.uid,
  nick: user.nick,
  avatar: avatar || user.avatar || "",
  text,
  ...(reviewDraft ? { kind: "review" } : {}),
  ...(communityClubs.some(([id]) => id === clubDraft) ? { club: clubDraft } : {}),
  ...(options ? { poll: { options } } : {}),
  ...(linkedDrama ? { drama: { id: linkedDrama.id, title: linkedDrama.title } } : {}),
  imageUrl: communityPostImage,
  spoiler: communityPostSpoiler,
  spoilerEpisode: communityPostSpoiler ? communityPostSpoilerEpisode.trim() : "",
  createdAt: Date.now()
};

    const response = await dbFetch("/communityPosts.json", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(post)
    });

    if (!response.ok) throw new Error("Pubblicazione non riuscita.");

    setCommunityPostText("");
    setReviewDraft(undefined);
    setPollDraft(undefined);
    setClubDraft("");
    if (clubFilter !== clubDraft) setClubFilter("");
    setCommunityNotice("");
    setCommunityPostImage("");
    setPostDramaId("");
    setComposerOpen(false);
    setCommunityPostSpoiler(false);
setCommunityPostSpoilerEpisode("");
    await loadCommunityPosts();
  } catch (error) {
    console.error(error);
    alert("Non è stato possibile pubblicare il post.");
  } finally {
    setCommunityPostLoading(false);
  }
};

const shareCommunityPost = async (post: CommunityPost) => {
  const url = new URL(location.pathname, location.origin);
  url.searchParams.set("post", post.id);
  try {
    if (navigator.share) await navigator.share({ title: "Post su Sakura Universe", url: url.href });
    else {
      await navigator.clipboard.writeText(url.href);
      setCommunityNotice("Link al post copiato.");
    }
  } catch (error) {
    if (!(error instanceof DOMException && error.name === "AbortError")) setCommunityNotice("Impossibile condividere il post.");
  }
};

const toggleCommunityLike = async (post: CommunityPost) => {
  if (!user) return;

  const liked = !!post.likes?.[user.uid];

  try {
    const response = await dbFetch(
      "/communityPosts/" + post.id + "/likes/" + user.uid + ".json",
      liked
        ? { method: "DELETE" }
        : {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: "true"
          }
    );

    if (!response.ok) throw new Error("Aggiornamento non riuscito.");

    setCommunityPosts((old) =>
      old.map((item) => {
        if (item.id !== post.id) return item;

        const likes = { ...item.likes };

        if (liked) delete likes[user.uid];
        else likes[user.uid] = true;

        return { ...item, likes };
      })
    );
  } catch (error) {
    console.error(error);
    alert("Non è stato possibile aggiornare il cuoricino.");
  }
};

const addCommunityComment = async (post: CommunityPost) => {
  if (!user) return;

  const text = (communityCommentDrafts[post.id] || "").trim();
  if (!text) return;

  if (text.length > 500) {
    alert("Il commento può contenere al massimo 500 caratteri.");
    return;
  }

  try {
    const replyTo = communityReplyTarget[post.id];
    const comment = {
      ...(replyTo && post.comments?.[replyTo] ? { replyTo } : {}),
      authorUid: user.uid,
      nick: user.nick,
      avatar: avatar || user.avatar || "",
      text,
      createdAt: Date.now()
    };

    const response = await dbFetch(
      "/communityPosts/" + post.id + "/comments.json",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(comment)
      }
    );

    if (!response.ok) throw new Error("Invio non riuscito.");

    setCommunityCommentDrafts((old) => ({
      ...old,
      [post.id]: ""
    }));

    setCommunityReplyTarget((current) => ({ ...current, [post.id]: "" }));
    await loadCommunityPosts();
  } catch (error) {
    console.error(error);
    alert("Non è stato possibile inviare il commento.");
  }
};
  const deleteCommunityPost = async (post: CommunityPost) => {
  if (!user || post.authorUid !== user.uid) return;

  const confirmed = await confirmAction(
    "Vuoi davvero eliminare questo post? Non potrai recuperarlo."
  );

  if (!confirmed) return;

  try {
    const response = await dbFetch(
      "/communityPosts/" + post.id + ".json",
      { method: "DELETE" }
    );

    if (!response.ok) throw new Error("Eliminazione non riuscita.");

    setCommunityPosts((old) => old.filter((item) => item.id !== post.id));
    setRevealedCommunityPostIds((old) => old.filter((id) => id !== post.id));
  } catch (error) {
    console.error(error);
    alert("Non è stato possibile eliminare il post.");
  }
};
const reactToStory = async (targetUid: string, emoji: string) => {
  if (!user) {
    alert("Accedi o registrati per reagire alle storie.");
    return;
  }

  try {
    const response = await dbFetch(
      "/story_reactions/" + targetUid + "/" + user.uid + ".json",
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          uid: user.uid,
          emoji,
          user: user.nick,
          time: Date.now()
        })
      }
    );

    if (!response.ok) {
      throw new Error("Invio della reazione non riuscito.");
    }

    setViewingStory((prev) =>
      prev ? { ...prev, lastSent: emoji } : null
    );
  } catch (error) {
    console.error("Errore invio reazione:", error);
    alert("Non è stato possibile inviare la reazione. Riprova.");
  }
};
  
  

  
    
const toggleFollowUser = async (targetUid: string) => {
  if (!user) {
    alert("Accedi o registrati nelle Impostazioni per seguire altri utenti!");
    return;
  }

  if (targetUid === user.uid) return;

  const isF = followingUids.includes(targetUid);
  const next = isF
    ? followingUids.filter((id) => id !== targetUid)
    : [...followingUids, targetUid];

  try {
    let response: Response;

    if (isF) {
      response = await dbFetch(
        "/followers/" + targetUid + "/" + user.uid + ".json",
        { method: "DELETE" }
      );
    } else {
      response = await dbFetch(
        "/followers/" + targetUid + "/" + user.uid + ".json",
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            uid: user.uid,
            nick: user.nick,
            avatar
          })
        }
      );
    }

    if (!response.ok) {
      throw new Error("Aggiornamento seguiti non riuscito.");
    }

    setFollowingUids(next);
    loadCommunity();
  } catch {
    alert("Non è stato possibile aggiornare i seguiti. Riprova.");
  }
};
  
  const toggleSecretFolder = (folderName: string) => {
    setSecretFolders((prev) =>
      prev.includes(folderName) ? prev.filter((f) => f !== folderName) : [...prev, folderName]
    );
  };

  const getP = (id: number) => tracker[id] || emptyP;
  const setP = (id: number, change: Partial<Prog> | ((progress: Prog) => Partial<Prog>)) => {
    setTracker((previous) => {
      const progress = previous[id] || emptyP;
      return { ...previous, [id]: { ...progress, ...(typeof change === "function" ? change(progress) : change) } };
    });
  };

  const saveDrama = (drama: Drama) => {
    setMyDramas((current) => current.some((item) => item.id === drama.id) ? current : [...current, drama]);
  };

  const addDramaToFolder = (drama: Drama, folder: string) => {
    if (!folders.includes(folder)) return;
    saveDrama(drama);
    setP(drama.id, (progress) => ({ folders: [...new Set([...(progress.folders || []), folder])] }));
  };

  const watchedEpisodes = (progress: Prog) => progress.watchedList?.length
    ? progress.watchedList : Array.from({ length: progress.watched }, (_, index) => index + 1);

  const updateEpisode = (d: Drama, episode: number, markOnly = false) => {
    saveDrama(d);
    setP(d.id, (progress) => {
      const current = watchedEpisodes(progress);
      const list = current.includes(episode)
        ? (markOnly ? current : current.filter((value) => value !== episode))
        : [...current, episode].sort((a, b) => a - b);
      return { watchedList: list, watched: list.length, watchlist: false };
    });
  };

  const toggleEpisode = (d: Drama, epNum: number) => updateEpisode(d, epNum);

  const markUpToEpisode = (d: Drama, maxEp: number) => {
    saveDrama(d);
    const nextList = Array.from({ length: maxEp }, (_, i) => i + 1);
    setP(d.id, { watchedList: nextList, watched: nextList.length, watchlist: false });
  };

  const addEp = (drama: Drama) => {
    const watched = new Set(watchedEpisodes(getP(drama.id)));
    let episode = 1;
    while (watched.has(episode)) episode++;
    if (episode <= drama.episodes) updateEpisode(drama, episode, true);
  };

  const toggleFolder = (id: number, folderName: string) => {
    setP(id, (progress) => {
      const folders = progress.folders || [];
      return { folders: folders.includes(folderName) ? folders.filter((name) => name !== folderName) : [...folders, folderName] };
    });
  };

  const isReservedList = (name: string) => builtInLists.some((list) => list === name);

  const addFolder = (value: string) => {
    const name = value.trim();
    if (!name || folders.includes(name) || isReservedList(name)) return false;
    setFolders((previous) => [...previous, name]);
    return true;
  };

  const createFolder = () => {
    if (addFolder(newFolder)) setActiveFolder(newFolder.trim());
    setNewFolder("");
  };

  const toggleSeasonReminders = (name: string) => {
    setListStyle((previous) => {
      const seasonReminders = { ...previous.seasonReminders };
      if (seasonReminders[name]) delete seasonReminders[name];
      else seasonReminders[name] = localDateString(new Date());
      return { ...previous, seasonReminders };
    });
  };

  const updateFolderReferences = (name: string, replacement?: string) => {
    const updateNames = (names: string[]) => [...new Set(names.flatMap((item) =>
      item === name ? (replacement ? [replacement] : []) : [item]))];
    setFolders(updateNames);
    setSecretFolders(updateNames);
    setTracker((previous) => Object.fromEntries(Object.entries(previous).map(([id, progress]) => [
      id, progress.folders?.includes(name) ? { ...progress, folders: updateNames(progress.folders) } : progress,
    ])));
    setListStyle((previous) => {
      const covers = { ...previous.covers };
      if (replacement && covers[name] && !covers[replacement]) covers[replacement] = covers[name];
      delete covers[name];
      const seasonReminders = { ...previous.seasonReminders };
      if (replacement && seasonReminders[name] && !seasonReminders[replacement]) seasonReminders[replacement] = seasonReminders[name];
      delete seasonReminders[name];
      return { ...previous, order: updateNames(previous.order || []), pinned: updateNames(previous.pinned || []), covers, seasonReminders };
    });
  };

  const mergeFolders = async (source: string, target: string) => {
    if (source === target || !folders.includes(source) || !folders.includes(target)) return;
    const count = myDramas.filter(({ id }) => getP(id).folders?.includes(source)).length;
    const privacy = secretFolders.includes(source) && !secretFolders.includes(target) ? " La lista di destinazione diventerà privata." : "";
    if (!await confirmAction(`Unire «${source}» in «${target}»? I titoli di «${source}» (${count}) passeranno alla destinazione senza duplicati. La lista di origine sarà rimossa.${privacy}`)) return;
    updateFolderReferences(source, target);
    if (activeFolder === source) setActiveFolder(target);
  };

  const renameFolder = (name: string) => {
    const next = window.prompt("Nuovo nome della lista", name)?.trim();
    if (!next || next === name || folders.includes(next) || isReservedList(next)) return;
    updateFolderReferences(name, next);
    if (activeFolder === name) setActiveFolder(next);
  };

  const [listRemoval, setListRemoval] = useState<{ uid?: string; label: string; memberships: Record<number, string[]> }>();
  const [selectedListTitles, setSelectedListTitles] = useState<number[]>([]);
  useEffect(() => { setSelectedListTitles([]); }, [activeFolder, user?.uid]);

  async function emptyPersonalLists(name?: string, ids?: number[]) {
    const uid = user?.uid;
    const allowed = new Set(name ? folders.filter((folder) => folder === name) : folders);
    const selectedIds = ids ? new Set(ids) : undefined;
    const memberships: Record<number, string[]> = {};
    for (const [id, progress] of Object.entries(tracker)) {
      if (selectedIds && !selectedIds.has(Number(id))) continue;
      const removed = progress.folders?.filter((folder) => allowed.has(folder));
      if (removed?.length) memberships[Number(id)] = removed;
    }
    const count = Object.keys(memberships).length;
    if (!count) return;
    const scope = name ? `da «${name}»` : "da tutte le liste personali";
    const subject = count === 1 ? "1 titolo" : `${count} titoli`;
    if (!await confirmAction(`Rimuovere ${subject} ${scope}? Progressi, voti e note resteranno salvati.`)) return;
    setTracker((current) => {
      const next = { ...current };
      for (const [id, removed] of Object.entries(memberships)) {
        const progress = current[Number(id)];
        if (progress?.folders) next[Number(id)] = { ...progress, folders: progress.folders.filter((folder) => !removed.includes(folder)) };
      }
      return next;
    });
    setSelectedListTitles([]);
    setListRemoval({ uid, label: `${subject} rimossi ${scope}.`, memberships });
  }

  function undoListRemoval() {
    if (!listRemoval || listRemoval.uid !== user?.uid) return;
    setTracker((current) => {
      const next = { ...current };
      for (const [id, removed] of Object.entries(listRemoval.memberships)) {
        const progress = current[Number(id)];
        if (progress) next[Number(id)] = {
          ...progress, folders: [...new Set([...(progress.folders || []), ...removed.filter((folder) => folders.includes(folder))])],
        };
      }
      return next;
    });
    setListRemoval(undefined);
  }

  const deleteFolder = async (name: string) => {
    if (!await confirmAction(`Eliminare la lista “${name}”? I titoli resteranno nella Watchlist.`)) return;
    updateFolderReferences(name);
    if (activeFolder === name) setActiveFolder("");
  };

const chatLoadVersion = useRef(0);
const loadChat = async (dramaId: number) => {
  const version = ++chatLoadVersion.current;
  if (!user) {
    setChatMsgs([]);
    return;
  }

  try {
    const response = await dbFetch(
      "/chats/" + dramaId + ".json"
    );

    if (!response.ok) {
      throw new Error("Caricamento commenti non riuscito.");
    }

    const data = await response.json();
    if (version !== chatLoadVersion.current) return;

    if (!data) {
      setChatMsgs([]);
      return;
    }

    const list: ChatMsg[] = Object.keys(data).map((k) => ({
      id: k,
      ...data[k]
    }));

    setChatMsgs(list);
  } catch (error) {
    if (version !== chatLoadVersion.current) return;
    console.error("Errore caricamento commenti:", error);
    setChatMsgs([]);
  }
};
  

useEffect(() => {
  if (user && selected) {
    loadChat(selected.id);
  } else {
    setChatMsgs([]);
  }
  setSendingChat(false);
  return () => {
    chatLoadVersion.current++;
    discussionSession.current++;
  };
}, [user?.uid, selected?.id]);
  
  
  

  
const sendChat = async () => {
  if (!user) {
    alert("Accedi o registrati per scrivere nella discussione.");
    return;
  }

  if (!selected || !chatText.trim()) return;
  const session = discussionSession.current;
  if (sendingDiscussionSession.current === session) return;
  sendingDiscussionSession.current = session;
  setSendingChat(true);

  const now = new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit"
  });

  const msg = {
    uid: user.uid,
    user: user.nick,
    avatar: avatar.startsWith("data:") ? avatar : "",
    ep: chatEp,
    text: chatText.trim(),
    spoiler: chatSpoiler,
    time: now
  };

  const messageId =
    user.uid +
    "_" +
    Date.now().toString(36) +
    "_" +
    Math.random().toString(36).slice(2);

  try {
    const response = await dbFetch(
      "/chats/" + selected.id + "/" + messageId + ".json",
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(msg)
      }
    );

    if (!response.ok) {
      throw new Error("Invio non riuscito");
    }

    if (discussionSession.current !== session) return;
    setChatText("");
    setChatSpoiler(false);
    void loadChat(selected.id);
  } catch (error) {
    console.error("Errore invio commento:", error);
    if (discussionSession.current === session) {
      alert("Non è stato possibile inviare il commento. Riprova.");
    }
  } finally {
    if (sendingDiscussionSession.current === session) sendingDiscussionSession.current = null;
    if (discussionSession.current === session) setSendingChat(false);
  }
};
  
  
 

  function openCommunityReport(target: ReportTarget) {
    if (!user || target.uid === user.uid) return;
    setReportTarget(target);
  }

  async function sendCommunityReport(target: ReportTarget, reason: string, details: string) {
    if (!user || target.uid === user.uid) throw new Error("Segnalazione non disponibile.");
    const reportId = crypto.randomUUID();
    const response = await dbFetch(`/reports/${user.uid}/${reportId}.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        reporterUid: user.uid,
        reporterNick: user.nick,
        reportedUid: target.uid || "",
        kind: target.kind,
        ...(target.postId ? { postId: target.postId } : {}),
        ...(target.dramaId ? { dramaId: target.dramaId } : {}),
        messageId: target.id,
        messageText: target.text,
        reason: details ? `${reason} · ${details}` : reason,
        createdAt: Date.now(),
        status: "pending",
      }),
    });
    if (!response.ok) throw new Error("Invio segnalazione non riuscito.");
  }

  const openStoryCreator = () => {
    setStoryDramaId(myDramas[0]?.id || 0);
    setStoryCustomImg("");
    setShowStoryCreator(true);
  };

  const visibleInbox = privateInbox.filter(({ otherUid }) => !preferences.hidden.includes(otherUid));
  const visiblePosts = communityPosts.filter((post) => !preferences.hidden.includes(post.authorUid) &&
    (!savedFeed || preferences.saved.includes(post.id)) && (!clubFilter || post.club === clubFilter));
  const fanSearch = normalizeFanSearch(fanQuery.trim().replace(/^@/, ""));
  const visibleFans = communityUsers.filter((fan) => !preferences.hidden.includes(fan.uid) &&
    [fan.nick, fan.username, typeof fan.nick === "string" ? fan.nick.replace(/\s+/g, "") : ""]
      .some((value) => typeof value === "string" && normalizeFanSearch(value).includes(fanSearch)));

  const hasOwnStory = myStory && Date.now() - myStory.createdAt < 86400000;

  const showCommunityView = (view: typeof communityView) => {
    setCommunityView(view);
    window.requestAnimationFrame(() => {
      communityHeader.current?.scrollIntoView({ block: "start" });
      communityHeader.current?.focus({ preventScroll: true });
    });
  };

  const navigate = (page: typeof nav) => {
    setNav(page);
    if (page === "Community") showCommunityView("feed");
    window.scrollTo(0, 0);
  };

  const openCatalogSearch = () => {
    navigate("Discover");
    window.requestAnimationFrame(() => catalogSearchInput.current?.focus());
  };

    useEffect(() => {
    const isSubOpen = !!(activePrivateConversation || selected || selectedActor || viewingStory || showStoryCreator || viewingProfile || showSettings || showImport || showPrivacy || showInstallHelp || nav !== "Home");
    if (isSubOpen) {
      window.history.pushState({ sakuraNav: true }, "");
    }
  }, [activePrivateConversation, selected?.id, selectedActor, viewingStory, showStoryCreator, viewingProfile, showSettings, showImport, showPrivacy, showInstallHelp, nav, communityView]);

  useEffect(() => {
    const onBack = () => {
      if (confirmation.current?.open) { confirmation.current.close(); return; }
      if (showInstallHelp) { setShowInstallHelp(false); return; }
      if (activePrivateConversation) { closePrivateChat(); return; }
      if (viewingStory) { setViewingStory(null); return; }
      if (showStoryCreator) { setShowStoryCreator(false); return; }
      if (selected) {
        setSelected(null);
        if (lastActor) { setSelectedActor(lastActor); setLastActor(null); }
        return;
      }
      if (selectedActor) { setSelectedActor(null); return; }
      if (viewingProfile) { setViewingProfile(null); return; }
      if (showSettings) { setShowSettings(false); return; }
      if (showImport) { setShowImport(false); return; }
      if (showPrivacy) { setShowPrivacy(false); return; }
      if (nav === "Community" && communityView !== "feed") {
        showCommunityView("feed");
        return;
      }
      if (nav === "Lists") {
        if (activeFolder) setActiveFolder("");
        else setNav("Profile");
        return;
      }
      if (nav !== "Home") { setNav("Home"); window.scrollTo(0, 0); }
    };
    window.addEventListener("popstate", onBack);
    return () => window.removeEventListener("popstate", onBack);
  }, [activePrivateConversation, viewingStory, showStoryCreator, selected, selectedActor, lastActor, viewingProfile, showSettings, showImport, showPrivacy, showInstallHelp, nav, communityView, activeFolder]);

  const loadOnAirSchedule = async (signal: AbortSignal) => {
    setScheduleStatus("loading");
    try {
      const params = new URLSearchParams({
        api_key: TMDB_KEY, language: "en-US", with_origin_country: asianRegions.join("|"),
        without_genres: excludedSeriesGenres.join(","), without_keywords: excludedSeriesKeywords, with_status: "0", sort_by: "popularity.desc",
      });
      const response = await fetch(`${getTmdb()}/discover/tv?${params}`, { signal });
      if (!response.ok) throw new Error("Calendario non disponibile");
      const { results = [] }: { results?: TmdbTvItem[] } = await response.json();
      const titles = mapTmdb(results.filter((item) => item.poster_path && isAsianDrama(item)).slice(0, 14));
      const detailed: Drama[] = [];
      for (let start = 0; start < titles.length && !signal.aborted; start += 4) {
        const batch = await Promise.all(titles.slice(start, start + 4).map(async (item) => {
          try {
            const response = await fetch(getTmdb() + "/tv/" + item.id + "?api_key=" + TMDB_KEY + "&language=it-IT", { signal });
            if (!response.ok) return item;
            const data = await response.json();
            const episode = data.next_episode_to_air || data.last_episode_to_air;
            return { ...item, episodes: data.number_of_episodes || item.episodes,
              nextAirDate: episode?.air_date, nextEpNum: episode?.episode_number };
          } catch {
            return item;
          }
        }));
        detailed.push(...batch);
      }
      if (!signal.aborted) {
        setOnAirShows(detailed);
        setScheduleStatus("ready");
      }
    } catch {
      if (!signal.aborted) setScheduleStatus("error");
    }
  };

  const loadTrailersRow = async (items: Drama[], signal: AbortSignal) => {
    const picks = items.slice(0, 8);
    const withVid: Drama[] = [];
    for (const d of picks) {
      if (signal.aborted) return;
      try {
        const res = await fetch(getTmdb() + "/tv/" + d.id + "/videos?api_key=" + TMDB_KEY, { signal });
        if (res.ok) {
          const data = await res.json();
          const tr = (data.results || []).find((v: any) => v.site === "YouTube" && (v.type === "Trailer" || v.type === "Teaser"));
          if (tr) withVid.push({ ...d, trailerKey: tr.key });
        }
      } catch {}
    }
    if (!signal.aborted) setTrailers(withVid);
  };

  const scheduleVisible = nav === "Calendar" || nav === "News";
  useEffect(() => {
    if (!user?.uid || !scheduleVisible) return;
    const controller = new AbortController();
    void loadOnAirSchedule(controller.signal);
    return () => controller.abort();
  }, [scheduleVisible, user?.uid]);

  useEffect(() => {
    if (!user?.uid || nav !== "News" || trending.length === 0) return;
    const controller = new AbortController();
    void loadTrailersRow(trending, controller.signal);
    return () => controller.abort();
  }, [nav, trending, user?.uid]);

  // Editorial shelves load independently of catalog filters and pagination.
  useEffect(() => {
    if (!user?.uid) return;
    const controller = new AbortController();
    const today = localDateString(new Date());
    const editorial = async (filters: Record<string, string>, dramaOnly = false) => {
      const params = new URLSearchParams({
        api_key: TMDB_KEY, language: "en-US", with_origin_country: asianRegions.join("|"),
        without_genres: excludedSeriesGenres.join(","), without_keywords: excludedSeriesKeywords,
        ...(dramaOnly ? { with_genres: "18" } : {}), ...filters,
      });
      const response = await fetch(`${getTmdb()}/discover/tv?${params}`, { signal: controller.signal });
      if (!response.ok) throw new Error("Impossibile caricare le selezioni.");
      const { results = [] }: { results?: TmdbTvItem[] } = await response.json();
      const items = results.filter((item) => (item.poster_path || item.backdrop_path) &&
        item.overview && item.overview.trim().length >= 20 && isAsianDrama(item));
      return mapTmdb(dramaOnly
        ? items.filter(({ genre_ids }) => genre_ids?.includes(18) && !genre_ids.includes(16))
        : items);
    };

    setHomeLoading(true);
    const recommendationStart = new Date();
    recommendationStart.setFullYear(recommendationStart.getFullYear() - 2);
    const recommendations = editorial({
      sort_by: "popularity.desc",
      "vote_count.gte": "40",
      "vote_average.gte": "7",
      "first_air_date.gte": localDateString(recommendationStart),
      "first_air_date.lte": today,
    }, true)
      .then((items) => {
        if (controller.signal.aborted) return;
        setTrending(items);
      })
      .catch(() => {});
    const recent = new Date();
    recent.setDate(recent.getDate() - 44);
    const newReleases = editorial({ sort_by: "popularity.desc", "first_air_date.gte": localDateString(recent), "first_air_date.lte": today })
      .then((items) => { if (!controller.signal.aborted) setLatest(items); })
      .catch(() => {});
    void Promise.allSettled([recommendations, newReleases]).then(() => {
      if (!controller.signal.aborted) setHomeLoading(false);
    });
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const nextMonth = new Date();
    nextMonth.setDate(nextMonth.getDate() + 30);
    void editorial({ sort_by: "first_air_date.asc", "first_air_date.gte": localDateString(tomorrow), "first_air_date.lte": localDateString(nextMonth) })
      .then((items) => { if (!controller.signal.aborted) setUpcoming(items.slice(0, 12)); })
      .catch(() => {});
    return () => controller.abort();
  }, [user?.uid]);

useEffect(() => {
  if (user) {
    loadCommunity();
    setCommunityReplyTarget({});
    void loadCommunityPosts();
  } else {
    setCommunityUsers([]);
    setCommunityPosts([]);
  }
  return () => communityFetch.current?.abort();
}, [user]);
    const translateToIt = async (txt: string): Promise<string> => {
    if (!txt || txt === "Trama non disponibile.") return txt;
    try {
      const res = await fetch("https://" + ["translate", "googleapis", "com"].join(".") + "/translate_a/single?client=gtx&sl=auto&tl=it&dt=t&q=" + encodeURIComponent(txt.slice(0, 900)));
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data?.[0])) {
          return data[0].map((part: any) => part[0]).join("");
        }
      }
    } catch {}
    return txt;
  };

  const enrichDrama = async (d: Drama): Promise<Drama> => {
    try {
      const [detRes, provRes, vidRes, credRes, revRes, simRes] = await Promise.all([
        fetch(getTmdb() + "/tv/" + d.id + "?api_key=" + TMDB_KEY + "&language=it-IT&append_to_response=content_ratings,keywords"),
        fetch(getTmdb() + "/tv/" + d.id + "/watch/providers?api_key=" + TMDB_KEY),
        fetch(getTmdb() + "/tv/" + d.id + "/videos?api_key=" + TMDB_KEY),
        fetch(getTmdb() + "/tv/" + d.id + "/credits?api_key=" + TMDB_KEY),
        fetch(getTmdb() + "/tv/" + d.id + "/reviews?language=en-US&api_key=" + TMDB_KEY),
        fetch(getTmdb() + "/tv/" + d.id + "/recommendations?api_key=" + TMDB_KEY + "&language=en-US")
      ]);
      let next: any = { ...d };
      if (detRes.ok) {
        const det = await detRes.json();
        next.originalTitle = det.original_name || d.originalTitle;
        next.episodes = det.number_of_episodes || d.episodes || 16;
        next.runtime = det.episode_run_time?.find((minutes: number) => minutes > 0) || d.runtime;
        const italyRating = det.content_ratings?.results?.find((item: { iso_3166_1: string }) => item.iso_3166_1 === "IT")?.rating;
        next.italyRating = typeof italyRating === "string" && italyRating.trim() ? italyRating.trim() : d.italyRating;
        next.broadcastStatus = det.status || d.broadcastStatus;
        next.nextAirDate = det.next_episode_to_air?.air_date;
        next.nextEpNum = det.next_episode_to_air?.episode_number;
        if (det.overview && det.overview.trim()) {
          next.description = det.overview;
        } else if (next.description && next.description !== "Trama non disponibile.") {
          next.description = await translateToIt(next.description);
        }
        if (det.backdrop_path) next.backdrop = getImg(det.backdrop_path, "w780");
        if (Array.isArray(det.genres) && det.genres.length) next.genreIds = det.genres.map((genre: { id: number }) => genre.id);
        if (Array.isArray(det.keywords?.results)) {
          next.keywordNames = det.keywords.results.flatMap((keyword: { name?: unknown }) =>
            typeof keyword?.name === "string" ? [keyword.name] : []);
        }
        if (typeof det.vote_count === "number") next.voteCount = det.vote_count;
        if (det.vote_average) next.score = Number(det.vote_average).toFixed(1);
      }
      if (provRes.ok) {
        const prov = await provRes.json();
        const it = prov.results?.IT;
        if (it) {
          next.providers = (Object.keys(providerModes) as (keyof typeof providerModes)[]).flatMap((mode) =>
            ((it[mode] || []) as Provider[]).map((provider) => ({ ...provider, mode })));
          next.watchLink = it.link || "";
        }
      }
      if (vidRes.ok) {
        const vid = await vidRes.json();
        const tr = (vid.results || []).find((v: any) => v.site === "YouTube" && (v.type === "Trailer" || v.type === "Teaser"));
        if (tr) next.trailerKey = tr.key;
      }
      if (credRes.ok) {
        const cred = await credRes.json();
        next.cast = (cred.cast || []).map((c: any) => ({ id: c.id, name: c.name, original_name: c.original_name, profile_path: c.profile_path, character: c.character }));
      }
      if (revRes.ok) {
        const rev = await revRes.json();
        next.reviews = (rev.results || []).slice(0, 3).map((r: any) => ({ id: r.id, author: r.author, content: r.content, rating: r.author_details?.rating }));
      }
      if (simRes.ok) {
        const sim = await simRes.json();
        next.similar = mapTmdb(((sim.results || []) as TmdbTvItem[]).filter((item) => item.poster_path && isAsianDrama(item)).slice(0, 8));
      }
      return next;
    } catch {}
    return d;
  };

  const actorRequest = useRef<AbortController | null>(null);
  useEffect(() => () => actorRequest.current?.abort(), []);

  const openActor = async (actor: CastMember) => {
    if (!actor.id) return;
    setActorWorkFilter("all");
    actorRequest.current?.abort();
    const controller = new AbortController();
    actorRequest.current = controller;
    const id = actor.id;
    setSelectedActor({ id, name: actor.name, originalName: actor.original_name, photo: getImg(actor.profile_path, "w185"), status: "loading" });
    try {
      const details = await catalogApi.actorDetails(id, controller.signal);
      if (controller.signal.aborted) return;
      setSelectedActor((current) => current?.id === id ? {
        ...current, details, originalName: details.original_name || current.originalName, photo: getImg(details.profile_path || actor.profile_path, "w342"), status: "ready",
      } : current);
    } catch {
      if (!controller.signal.aborted) setSelectedActor((current) => current?.id === id ? { ...current, status: "error" } : current);
    }
  };

  const openDrama = async (d: Drama, keepActor = false) => {
    if (!keepActor) setLastActor(null);
    setDetailArtwork({ id: d.id, url: d.backdrop || d.image });
    setDramaSection("panoramica");
    setSelected(d);
    setChatText("");
    setChatEp("Generale");
    setChatSpoiler(false);
    setRevealedIds([]);
    setChatMsgs([]);
    const full = await enrichDrama(d);
    setSelected((curr) => (curr?.id === d.id ? full : curr));
    if (full.backdrop) {
      const url = full.backdrop;
      setDetailArtwork((current) => current.id === d.id && !current.url ? { id: d.id, url } : current);
    }
    setMyDramas((prev) => prev.map((x) => (x.id === d.id ? full : x)));
  };

  const toggleDramaWatchlist = (drama: Drama) => {
    const saved = getP(drama.id).watchlist;
    if (!saved) saveDrama(drama);
    setP(drama.id, { watchlist: !saved });
  };

  const handleBulkImport = async () => {
    const lines = bulkText.split("\n").map((l) => l.trim()).filter(Boolean);
    if (!lines.length) return;
    setLoading(true);
    const fetched: Drama[] = [];
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const idMatch = line.match(/[?&]id=(\d+)/);
      try {
        if (idMatch) {
          const tmdbId = Number(idMatch[1]);
          if (myDramas.some((x) => x.id === tmdbId) || fetched.some((x) => x.id === tmdbId)) continue;
          const detRes = await fetch(getTmdb() + "/tv/" + tmdbId + "?api_key=" + TMDB_KEY + "&language=en-US");
          if (detRes.ok) {
            const det = await detRes.json();
            const metadata = { ...det, genre_ids: det.genres?.map(({ id }: { id: number }) => id) ?? det.genre_ids };
            if (!isAsianDrama(metadata)) continue;
            const base = mapTmdb([metadata])[0];
            const full = await enrichDrama(base);
            fetched.push(full);
            continue;
          }
        }
        if (line.startsWith("http")) continue;
        const cleanTitle = line.replace(/^\d+[.)\s-]+/, "").split("|")[0].trim();
        if (cleanTitle.length < 2) continue;
        const url = getTmdb() + "/search/tv?api_key=" + TMDB_KEY + "&language=en-US&query=" + encodeURIComponent(cleanTitle);
        const res = await fetch(url);
        if (!res.ok) continue;
        const { results = [] }: { results?: TmdbTvItem[] } = await res.json();
        const match = results.find(isAsianDrama);
        if (match) {
          const base = mapTmdb([match])[0];
          if (myDramas.some((x) => x.id === base.id) || fetched.some((x) => x.id === base.id)) continue;
          const full = await enrichDrama(base);
          fetched.push(full);
        }
      } catch {}
    }
    setLoading(false);
    if (!fetched.length) {
      alert("Nessun nuovo drama asiatico trovato tra i titoli inseriti.");
      return;
    }
    setMyDramas((previous) => [...fetched.filter((item) => !previous.some(({ id }) => id === item.id)), ...previous]);
    setBulkText("");
    setShowImport(false);
    setActiveFolder("");
    navigate("Lists");
  };

  const restoreCollection = (data: Partial<CollectionData>, replace: boolean) => {
    if (!profileReady) return;
    const { myDramas: dramas, tracker: progress, folders: lists, secretFolders: hidden, listStyle: style, watchedFilms: films } = data;
    if (dramas) setMyDramas((current) => [...new Map([...(replace ? [] : current), ...dramas.filter(({ id }) =>
      replace || !current.some((item) => item.id === id))].map((item) => [item.id, item])).values()]);
    if (progress) setTracker((current) => replace ? progress : { ...progress, ...current });
    if (lists) setFolders((current) => replace ? lists : [...new Set([...current, ...lists])]);
    if (hidden) setSecretFolders((current) => replace ? hidden : [...new Set([...current, ...hidden])]);
    if (style) setListStyle((current) => replace ? style : {
      order: [...new Set([...(current.order || []), ...(style.order || [])])],
      pinned: [...new Set([...(current.pinned || []), ...(style.pinned || [])])],
      covers: { ...style.covers, ...current.covers },
      seasonReminders: { ...style.seasonReminders, ...current.seasonReminders },
    });
    if (films) setWatchedFilms((current) => replace ? films : { ...films, ...current });
  };

  const shareApp = () => {
    const link = "https://" + ["sakura-drama-tv", "vercel", "app"].join(".") + "/";
    if (navigator.share) {
      navigator.share({ title: "SAKURA K-DRAMA", text: "Vieni a parlare di drama asiatici con me su Sakura Universe!", url: link });
    } else {
      navigator.clipboard?.writeText(link);
      alert("Link copiato! Incollalo su WhatsApp per condividerlo.");
    }
  };

  const shareFolderList = (folderName: string, list: Drama[]) => {
    if (!list.length) return;
    const rows = list.map((d, idx) => `${idx + 1}. ${d.title} (${d.country})`).join("\n");
    const msg = `La mia lista "${folderName}" su SAKURA K-DRAMA:\n\n${rows}\n\nScoprila su: https://vercel.app`;
    if (navigator.share) {
      navigator.share({ title: `Lista ${folderName}`, text: msg });
    } else {
      navigator.clipboard?.writeText(msg);
      alert("Lista copiata negli appunti! Incollala su WhatsApp per condividerla.");
    }
  };
  const inProgress = myDramas.filter((d) => {
    const progress = getP(d.id);
    return !progress.abandoned && !progress.paused && progress.watched > 0 && progress.watched < d.episodes;
  });
  const personal = usePersonalDrama(user?.uid || "", inProgress.slice(0, 8).map(({ id }) => id).join(","), catalogApi);
  const continueWatching = myDramas.flatMap((drama) => {
    const progress = getP(drama.id);
    const total = personal.episodeCount(drama);
    if (progress.abandoned || progress.paused || progress.watched === 0 || progress.watched >= total) return [];
    const watched = new Set(watchedEpisodes(progress));
    let episode = 1;
    while (watched.has(episode)) episode++;
    if (episode > total) return [];
    const next = personal.upcoming(drama);
    const date = next?.season_number === 1 && next.episode_number === episode ? next.air_date : undefined;
    return [{ drama, episode, date }];
  });
  const toStart = myDramas.filter((drama) => {
    const progress = getP(drama.id);
    return progress.watchlist && !progress.abandoned && !progress.paused && progress.watched === 0;
  });
  const totEp = myDramas.reduce((s, d) => s + getP(d.id).watched, 0);
  const viewingHistory = nav === "Profile" ? [...new Map(myDramas.map((drama) => [drama.id, drama])).values()].flatMap((drama) => {
    const progress = getP(drama.id);
    if (!progress.watched) return [];
    return [{
      id: drama.id,
      hasSavedGenres: Boolean(drama.genreIds?.length),
      completed: drama.episodes > 0 && progress.watched >= drama.episodes,
      episodes: watchedEpisodes(progress),
    }];
  }) : [];
  const doneCount = viewingHistory.filter(({ completed }) => completed).length;
  const completedRewatches = myDramas.reduce((count, drama) => count + (getP(drama.id).rewatches || 0), 0);
  const filmCount = Object.keys(watchedFilms).length;
  const shareablePostDramas = nav === "Community" ? myDramas.filter(({ id }) => {
    const assigned = getP(id).folders || [];
    return !assigned.length || assigned.some((folder) => !secretFolders.includes(folder));
  }) : [];

  

  const inFolder = (drama: Drama, name: string) => {
    const progress = getP(drama.id);
    if (name === "Watchlist") return true;
    if (name === "Da guardare" && !folders.includes(name)) return progress.watchlist && !progress.abandoned && !progress.paused && progress.watched === 0;
    if (name === "Preferiti") return progress.favorite;
    if (name === "In visione" && !folders.includes(name)) return progress.watched > 0 && progress.watched < drama.episodes && !progress.paused && !progress.abandoned;
    if (name === "Completati") return progress.watched === drama.episodes;
    if (name === "In pausa") return progress.paused && !progress.abandoned;
    if (name === "Abbandonati" && !folders.includes(name)) return progress.abandoned === true;
    return (progress.folders || []).includes(name);
  };
  const actorWorks = [...(selectedActor?.details?.works || []), ...(selectedActor?.details?.otherWorks || [])];
  const actorUpcoming = actorWorks.filter((work) => work.firstAir && work.firstAir > localDateString(new Date()))
    .sort((a, b) => (a.firstAir || "").localeCompare(b.firstAir || ""))[0];
  const filteredActorWorks = actorWorks.filter((work) => {
    if (actorWorkFilter === "drama" || actorWorkFilter === "film" || actorWorkFilter === "variety") return work.format === actorWorkFilter;
    if (actorWorkFilter === "watched" && work.format === "film") return Object.hasOwn(watchedFilms, work.id);
    if ((actorWorkFilter === "watched" || actorWorkFilter === "saved") && work.format !== "drama") return false;
    if (actorWorkFilter === "upcoming") return !!work.firstAir && work.firstAir > localDateString(new Date());
    if (actorWorkFilter === "watched") return work.episodes > 0 && getP(work.id).watched >= (myDramas.find(({ id }) => id === work.id)?.episodes ?? work.episodes);
    if (actorWorkFilter === "saved") return myDramas.some(({ id }) => id === work.id);
    return true;
  });
  const folderDramas = myDramas.filter((drama) => inFolder(drama, activeFolder) &&
    drama.title.toLowerCase().includes(listSearch.trim().toLowerCase()));

  const pickRandomDrama = () => {
    if (!folderDramas.length) return;
    const rnd = folderDramas[Math.floor(Math.random() * folderDramas.length)];
    openDrama(rnd);
  };

  const calDays = Array.from({ length: 7 }, (_, i) => {
    const dt = new Date();
    dt.setDate(dt.getDate() + i);
    const iso = localDateString(dt);
    const dayName = dt.toLocaleDateString("it-IT", { weekday: "long" }).toUpperCase();
    const dayLabel = dt.toLocaleDateString("it-IT", { day: "numeric", month: "long" });
    return { idx: i, iso, dayName, dayLabel };
  });

  const activeCalObj = calDays[selectedCalDay] || calDays[0];
  const followedDayShows = personal.episodes.flatMap((episode) => {
    const drama = myDramas.find(({ id }) => id === episode.id);
    return drama && episode.air_date === activeCalObj.iso
      ? [{ ...drama, nextAirDate: episode.air_date, nextEpNum: episode.episode_number }] : [];
  });
  const actorDayShows = personal.actorReleases.filter(({ drama }) => drama.firstAir === activeCalObj.iso)
    .map(({ drama }) => drama);
  const dayShows = [...new Map<number, Drama>([
    ...(!calendarFollowedOnly ? onAirShows.filter(({ nextAirDate }) => nextAirDate === activeCalObj.iso) : []),
    ...(!calendarFollowedOnly ? upcoming.filter(({ firstAir }) => firstAir === activeCalObj.iso) : []),
    ...actorDayShows, ...followedDayShows,
  ].map((drama) => [drama.id, drama])).values()];

  const subscriptions = profileReady && user ? myDramas.flatMap((drama) => {
    const dates = (getP(drama.id).folders || [])
      .filter((name) => folders.includes(name))
      .map((name) => listStyle.seasonReminders?.[name])
      .filter((date): date is string => !!date)
      .sort();
    return dates.length ? [{ id: drama.id, title: drama.title, since: dates[0] }] : [];
  }) : [];
  const reminderInbox = useSeasonReminders(user?.uid || "", subscriptions, catalogApi.loadSeasons);
  const communityReplies = personal.reminders.community && user && communityFeedStatus === "ready"
    ? communityPosts.filter((post) => !preferences.hidden.includes(post.authorUid)).flatMap((post) =>
      Object.values(post.comments || {}).filter((comment) => comment.authorUid && comment.authorUid !== user.uid &&
        !preferences.hidden.includes(comment.authorUid) && Number.isFinite(comment.createdAt) &&
        comment.createdAt >= Date.now() - 30 * 86400000 && comment.createdAt <= Date.now() + 60000 &&
        (post.authorUid === user.uid || !!comment.replyTo && post.comments?.[comment.replyTo]?.authorUid === user.uid))
        .map((comment) => ({ post, comment, key: `${post.id}:${comment.id}` })))
      .sort((a, b) => b.comment.createdAt - a.comment.createdAt) : [];
  const unreadReplies = communityReplies.filter(({ key }) => !replyReadIds.includes(key));
  useEffect(() => {
    if (!user || !personal.reminders.community || nav !== "Reminders") return;
    const refresh = () => { void loadCommunityPosts(true); };
    refresh();
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [user?.uid, nav, personal.reminders.community]);

  function openCommunityReply(postId: string) {
    const next = [...new Set([...replyReadIds, ...communityReplies.filter(({ post }) => post.id === postId).map(({ key }) => key)])].slice(-1000);
    setReadReplies({ uid: preferenceUid, ids: next });
    try { localStorage.setItem(replyReadKey, JSON.stringify(next)); } catch {}
    sharedPost.current = postId;
    setSavedFeed(false);
    setClubFilter("");
    setCommunityView("feed");
    setOpenCommunityComments(postId);
    navigate("Community");
  }
  const openReminders = () => navigate("Reminders");
  useEffect(() => {
    if (nav === "Reminders") { if (personal.reminders.seasons) reminderInbox.markRead(); personal.markRead(); }
  }, [nav, reminderInbox.unread, personal.unread, personal.reminders.seasons]);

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
        <>
        {personal.reminders.seasons && <SeasonReminders inbox={reminderInbox} tracking={subscriptions.length > 0}
          onCalendar={() => navigate("Calendar")} onOpenTitle={(id) => {
            const drama = myDramas.find((item) => item.id === id);
            if (drama) void openDrama(drama);
          }} />}
        {personal.reminders.episodes && <section className="sk-card sk-personal-panel" aria-label="Promemoria episodi">
          <h2>Prossimi episodi</h2>
          {personal.episodes.length ? <ul className="sk-personal-events">
            {personal.episodes.map((event) => {
              const drama = myDramas.find(({ id }) => id === event.id);
              return drama && <li key={event.key}><button type="button" className="sk-sec-link" onClick={() => void openDrama(drama)}>{drama.title}</button>
                <span>Stagione {event.season_number} · Episodio {event.episode_number}</span>
                <time dateTime={event.air_date}>{event.air_date.split("-").reverse().join("/")}</time></li>;
            })}
          </ul> : <p className="sk-muted">Nessun episodio con una data disponibile. Puoi attivare i promemoria dalla scheda di un drama.</p>}
        </section>}
        {personal.reminders.actorReleases && <section className="sk-card sk-personal-panel" aria-label="Uscite degli attori seguiti">
          <h2>Attori seguiti · prossimi 7 giorni</h2>
          {personal.recentActorReleases.length ? <ul className="sk-personal-events">
            {personal.recentActorReleases.map(({ drama, actor }) => <li key={drama.id}>
              <button type="button" className="sk-sec-link" onClick={() => void openDrama(drama)}>{drama.title}</button>
              <span>{actor} · {drama.firstAir?.split("-").reverse().join("/")}</span>
            </li>)}
          </ul> : <p className="sk-muted">Nessuna uscita degli attori seguiti questa settimana.</p>}
        </section>}
        {personal.reminders.actorBirthdays && <section className="sk-card sk-personal-panel" aria-label="Compleanni degli attori seguiti">
          <h2>Compleanni degli attori seguiti</h2>
          {personal.actorBirthdays.length ? <ul className="sk-personal-events">
            {personal.actorBirthdays.map(({ id, name, date, key }) => <li key={key}>
              <button type="button" className="sk-sec-link" onClick={() => void openActor({ id, name, profile_path: "" })}>{name}</button>
              <time dateTime={date}>{date.split("-").slice(1).reverse().join("/")}</time>
            </li>)}
          </ul> : <p className="sk-muted">Nessun compleanno disponibile nei prossimi sette giorni.</p>}
        </section>}
        {personal.reminders.community && <section className="sk-card sk-personal-panel" aria-label="Risposte Community">
          <h2>Risposte Community</h2>
          {communityFeedStatus === "loading" && <p role="status">Caricamento delle risposte…</p>}
          {communityFeedStatus === "error" && <p role="alert">Risposte non disponibili.</p>}
          {communityFeedStatus === "ready" && (communityReplies.length ? <ul className="sk-personal-events">
            {communityReplies.map(({ post, comment, key }) => <li key={key}>
              <button type="button" className="sk-sec-link" onClick={() => openCommunityReply(post.id)}>
                {comment.nick || "Un fan"} · {post.authorUid === user.uid ? "Commento al tuo post" : "Risposta al tuo commento"}
                {!replyReadIds.includes(key) && " · Nuovo"}
              </button>
              <time dateTime={new Date(comment.createdAt).toISOString()}>{new Date(comment.createdAt).toLocaleDateString("it-IT")}</time>
            </li>)}
          </ul> : <p className="sk-muted">Nessuna risposta negli ultimi 30 giorni.</p>)}
        </section>}
        {!personal.reminders.seasons && !personal.reminders.episodes && !personal.reminders.actorReleases && !personal.reminders.actorBirthdays && !personal.reminders.community &&
          <p className="sk-muted">Tutti gli avvisi in app sono disattivati.</p>}
        </>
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
        <>
          <header className="sk-catalog-heading sk-secondary-heading">
            <SakuraIcon name="play" /><h1>Da vedere</h1>
            <button className="sk-add-pill" onClick={() => navigate("Discover")}>+ Esplora</button>
          </header>

          <section aria-labelledby="sk-watch-continue">
            <h2 id="sk-watch-continue">Continua a guardare</h2>
            <WatchProgress items={continueWatching} onOpen={openDrama}
              onMark={(drama, episode) => updateEpisode(drama, episode, true)} />
            {!continueWatching.length && <p className="sk-muted">Nessun drama in corso.</p>}
          </section>
          <section className="sk-personal-panel" aria-labelledby="sk-watch-start">
            <h2 id="sk-watch-start">Da iniziare</h2>
            <WatchProgress items={toStart.map((drama) => ({ drama, episode: 1 }))} onOpen={openDrama}
              onMark={(drama, episode) => updateEpisode(drama, episode, true)} />
            {!toStart.length && <p className="sk-muted">Salva un drama in «Da iniziare» per ritrovarlo qui.</p>}
          </section>
        </>
      )}
      {nav === "Profile" && (
        <section className="sk-profile-page" aria-labelledby="sk-profile-name">
          <div className="sk-profile-card">
            <div className="sk-profile-cover">
              {cover && <img src={cover} alt="" style={{ objectPosition: `center ${coverPos}` }} />}
              <div className="sk-profile-cover-actions">
                <label className="sk-profile-upload">Cambia copertina
                  <input type="file" accept="image/*" aria-label="Cambia copertina" onChange={handleCoverUpload} />
                </label>
                {cover && <button type="button" className="sk-add-pill" aria-label="Sposta copertina" onClick={() => {
                  const next = coverPos === "50%" ? "15%" : coverPos === "15%" ? "85%" : "50%";
                  setCoverPos(next);
                  localStorage.setItem("sakura_cover_pos", next);
                }}>↕ Sposta</button>}
              </div>
            </div>
            <div className="sk-profile-identity">
              <div className="sk-profile-avatar">{avatar ? <img src={avatar} alt="" /> : <SakuraFlower />}</div>
              <h1 id="sk-profile-name">{user.nick}</h1>
              <p>@{user.nick.toLocaleLowerCase("it").replace(/\s+/g, "")}</p>
              <div className="sk-profile-photo-actions">
                <label className="sk-profile-upload">Cambia foto
                  <input type="file" accept="image/*" aria-label="Cambia foto" onChange={handleAvatarUpload} />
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
            <button type="button" onClick={() => { setActiveFolder(""); navigate("Lists"); }}><SakuraIcon name="lists" />Le mie liste<span aria-hidden="true">›</span></button>
            <button type="button" onClick={() => navigate("Watch")}><SakuraIcon name="play" />Da vedere<span aria-hidden="true">›</span></button>
            <button type="button" onClick={() => navigate("Calendar")}><SakuraIcon name="bell" />Calendario<span aria-hidden="true">›</span></button>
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
      )}

      {nav === "Lists" && listRemoval && listRemoval.uid === user?.uid && (
        <div className="sk-card" role="status">{listRemoval.label} <button type="button" className="sk-sec-link" onClick={undoListRemoval}>Annulla</button></div>
      )}
      {nav === "Lists" && !activeFolder && (
            <SakuraLists tiles={[...new Set([...builtInLists.filter((name) => name !== "In pausa"), ...folders, "In pausa"])].map((name) => ({
              name, count: myDramas.filter((drama) => inFolder(drama, name)).length,
              custom: folders.includes(name), secret: secretFolders.includes(name),
            }))} style={listStyle} onStyle={setListStyle}
              onOpen={(name, edit = false) => { setActiveFolder(name); setListSearch(""); setEditLists(edit); navigate("Lists"); }}
              onCreate={addFolder} onRename={renameFolder} onDelete={deleteFolder} onMerge={(source, target) => void mergeFolders(source, target)} onEmpty={(name) => void emptyPersonalLists(name)} onToggleReminders={toggleSeasonReminders} />
      )}
      {nav === "Lists" && activeFolder && (
                <>
                  <header className="sk-catalog-heading sk-list-detail-heading">
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <button className="sk-icon-btn" onClick={() => { setActiveFolder(""); navigate("Lists"); }} title="Tutte le liste">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
                      </button>
                      <h1>{activeFolder === "Watchlist" ? "Tutti i titoli" : activeFolder}{secretFolders.includes(activeFolder) ? " 🔒" : ""}</h1>
                    </div>
                                        <div style={{ display: "flex", gap: "8px" }}>
                      {folderDramas.length > 1 && (
                        <button className="sk-icon-btn" onClick={pickRandomDrama} title="Pesca un titolo a caso">
                          🎲
                        </button>
                      )}
                      {folderDramas.length > 0 && !secretFolders.includes(activeFolder) && (
                        <button className="sk-icon-btn" onClick={() => shareFolderList(activeFolder, folderDramas)} title="Condividi lista">
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
                        </button>
                      )}
                      <button className="sk-icon-btn" onClick={() => setEditLists(!editLists)} title="Gestisci liste">
                        {editLists ? (
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                        ) : (
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                        )}
                      </button>
                    </div>
                    
                  </header>
                  

          <div className="sk-search-bar" style={{ marginBottom: "14px" }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9e7b89" strokeWidth="2.3"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input placeholder={`Cerca in ${activeFolder}...`} value={listSearch} onChange={(e) => setListSearch(e.target.value)} />
            {listSearch && (
              <button onClick={() => setListSearch("")} style={{ background: "none", border: "none", color: "#e63973", fontWeight: 800, cursor: "pointer", padding: "0 6px" }}>✕</button>
            )}
          </div>

          {editLists && (
            <div className="sk-card">
              <div style={{ display: "flex", gap: "8px", marginBottom: folders.includes(activeFolder) ? "12px" : "0" }}>
                <input style={{ flex: 1, background: "#fdf6f8", color: "#1f171b", border: "1px solid #efd0dc", borderRadius: "99px", padding: "8px 14px", fontSize: "0.84rem", outline: "none" }} placeholder="Nuova lista personale..." value={newFolder} onChange={(e) => setNewFolder(e.target.value)} />
                <button className="sk-add-pill" onClick={createFolder}>+ Crea</button>
              </div>
              {folders.includes(activeFolder) && (
                <>
                  <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
                    <button onClick={() => toggleSecretFolder(activeFolder)} className={`sk-pill ${secretFolders.includes(activeFolder) ? "active" : ""}`} style={{ padding: "5px 12px", fontSize: "0.74rem" }}>
                      {secretFolders.includes(activeFolder) ? "🔒 Cartella Segreta (attiva)" : "🔓 Cartella Pubblica"}
                    </button>
                    <div style={{ display: "flex", gap: "10px" }}>
                      <button onClick={() => renameFolder(activeFolder)} style={{ background: "none", border: "none", color: "#e63973", fontSize: "0.75rem", fontWeight: 700, cursor: "pointer" }}>Rinomina</button>
                      <button onClick={() => deleteFolder(activeFolder)} style={{ background: "none", border: "none", color: "#dc2626", fontSize: "0.75rem", fontWeight: 700, cursor: "pointer" }}>Elimina</button>
                    </div>
                  </div>
                  {myDramas.length > 0 && (
                    <div style={{ display: "flex", gap: "6px", overflowX: "auto", paddingBottom: "4px" }}>
                      {myDramas.map((d) => {
                        const inF = (getP(d.id).folders || []).includes(activeFolder);
                        return (
                          <button key={d.id} onClick={() => toggleFolder(d.id, activeFolder)} className={`sk-pill ${inF ? "active" : ""}`} style={{ padding: "5px 12px", fontSize: "0.74rem" }}>
                            {inF ? `✓ ${d.title}` : `+ ${d.title}`}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {editLists && folders.includes(activeFolder) && folderDramas.length > 0 && (
            <section className="sk-card sk-list-bulk" aria-label="Rimozione multipla">
              <button type="button" className="sk-sec-link" disabled={!selectedListTitles.length}
                onClick={() => void emptyPersonalLists(activeFolder, selectedListTitles)}>
                Rimuovi selezionati ({selectedListTitles.length})
              </button>
              {folderDramas.map((drama) => <label key={drama.id}>
                <input type="checkbox" checked={selectedListTitles.includes(drama.id)} onChange={(event) => {
                  const { checked } = event.target;
                  setSelectedListTitles((current) => checked ? [...current, drama.id] : current.filter((id) => id !== drama.id));
                }} /> {drama.title}
              </label>)}
            </section>
          )}
          {folderDramas.length === 0 ? (
            <div className="sk-card" style={{ textAlign: "center", padding: "28px 16px" }}>
              <p className="sk-muted">Nessun titolo trovato in questa raccolta.</p>
            </div>
          ) : (
            <div className="sk-grid3">
              {folderDramas.map((d) => {
                const p = getP(d.id);
                const badge = p.watched === d.episodes ? "Finale" : p.watched > 0 ? `Ep. ${p.watched}` : "Nuovo";
                return (
                  <div key={d.id} onClick={() => openDrama(d)}>
                    <div className="sk-grid-item">
                      {d.image ? <img src={d.image} alt={d.title} /> : <div style={{ aspectRatio: "2/3", background: "#fce8ef", borderRadius: "12px", display: "flex", alignItems: "center", justifyContent: "center", padding: "8px", textAlign: "center", fontSize: "0.75rem" }}>{d.title}</div>}
                      <span className="sk-grid-badge">{badge}</span>
                    </div>
                    <div className="sk-grid-title">{d.title}</div>
                  </div>
                );
              })}
            </div>
          )}
                                  </>
      )}
            {nav === "Calendar" && (
        <>
          <header className="sk-catalog-heading sk-secondary-heading">
            <SakuraIcon name="bell" />
            <div><h1>Calendario delle uscite</h1><p>Programmazione e debutti · {activeCalObj.dayLabel}</p></div>
            <button className="sk-pill active" onClick={() => setSelectedCalDay(0)}>Oggi</button>
          </header>

          <button type="button" className="sk-add-pill" aria-pressed={calendarFollowedOnly}
            onClick={() => setCalendarFollowedOnly((current) => !current)}>Solo titoli e attori seguiti</button>
          <div className="sk-calendar-days" role="group" aria-label="Giorno di programmazione">
            {calDays.map((c) => (
              <button type="button" key={c.iso} aria-pressed={c.idx === selectedCalDay}
                onClick={() => setSelectedCalDay(c.idx)}>
                <strong>{c.dayName}</strong><span>{c.dayLabel}</span>
              </button>
            ))}
          </div>

          <div className="sk-card" style={{ padding: "12px", marginBottom: "18px", borderRadius: "22px" }}>
            {dayShows.length === 0 ? (
              <div style={{ textAlign: "center", padding: "18px 8px" }}>
                {scheduleStatus === "loading" && <p className="sk-muted" role="status">Caricamento del calendario…</p>}
                {scheduleStatus === "error" && <p className="sk-muted" role="alert">Impossibile caricare il calendario.</p>}
                {scheduleStatus === "ready" && <p className="sk-muted">Nessuna uscita programmata per {activeCalObj.dayName.toLowerCase()}.</p>}
              </div>
            ) : (
              dayShows.map((d, idx) => (
                <button
                  type="button"
                  key={d.id}
                  onClick={() => openDrama(d)}
                  style={{
                    display: "flex",
                    width: "100%",
                    border: 0,
                    background: "transparent",
                    textAlign: "left",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "10px",
                    padding: "10px 4px",
                    borderBottom: idx < dayShows.length - 1 ? "1px solid #f7e4ec" : "none",
                    cursor: "pointer"
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
                    {d.image && <img src={d.image} alt="" loading="lazy" decoding="async" style={{ width: "44px", height: "62px", borderRadius: "10px", objectFit: "cover", flexShrink: 0 }} />}
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: "0.7rem", fontWeight: 800, color: "#e63973" }}>{d.country} · {d.nextAirDate || activeCalObj.iso}</div>
                      <strong style={{ display: "block", fontSize: "0.88rem", color: "#1f171b", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{d.title}</strong>
                    </div>
                  </div>
                  <span style={{ background: "#fdf6f8", border: "1px solid #efd0dc", color: "#8c1d40", padding: "5px 10px", borderRadius: "99px", fontSize: "0.72rem", fontWeight: 800, flexShrink: 0 }}>
                    {d.nextEpNum ? `Episodio ${d.nextEpNum}` : d.firstAir === activeCalObj.iso ? "Debutto" : "In onda"}
                  </span>
                </button>
              ))
            )}
          </div>

          {!calendarFollowedOnly && upcoming.length > 0 && <section aria-label="Prossimi debutti">
          <div className="sk-sec-bar"><h2>Prossimi debutti</h2></div>
          <div className="sk-carousel">
            {upcoming.filter((drama) => drama.firstAir && drama.firstAir > localDateString(new Date())).map((d) => (
              <button type="button" className="sk-poster" key={d.id} onClick={() => openDrama(d)}>
                <img src={d.image} alt={d.title} loading="lazy" />
              </button>
            ))}
          </div>
          </section>}
        </>
      )}
      {nav === "Community" && (
        <section className="sk-community" aria-labelledby="community-title">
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
              ["fans", "Fan", "heart"],
              ["messages", "Messaggi", "mail"],
            ] as const).map(([view, label, icon]) => {
              const unread = view === "messages" && visibleInbox.some((item) => (item.unreadCount ?? 0) > 0);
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

          {(communityView === "stories" || communityView === "feed") && (
            <section className="sk-community-stories" aria-labelledby="community-stories">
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
                {communityUsers.filter((fan) => fan.myStory && Date.now() - fan.myStory.createdAt < 86400000 && !preferences.hidden.includes(fan.uid)).map((fan) => (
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
              <aside className="sk-community-rules" aria-label="Domanda della settimana">
                <strong>Domanda della settimana</strong>
                <p>{[
                  "Quale drama consiglieresti a chi non ne ha mai visto uno?",
                  "Quale personaggio secondario meritava una storia tutta sua?",
                  "Quale colonna sonora ti ha ricordato un drama dopo il finale?",
                  "Quale drama vorresti poter rivedere per la prima volta?",
                ][Math.floor(Date.now() / 604800000) % 4]}</p>
              </aside>
              <div className="sk-catalog-sections" role="group" aria-label="Club tematici">
                <button type="button" aria-pressed={!clubFilter} onClick={() => setClubFilter("")}>Tutti i club</button>
                {communityClubs.map(([id, label]) => <button key={id} type="button"
                  aria-pressed={clubFilter === id} onClick={() => setClubFilter(id)}>{label}</button>)}
              </div>
              {!composerOpen && <button type="button" className="sk-community-compose-trigger" onClick={() => {
                if (!communityPostText.trim() && !reviewDraft) setClubDraft(clubFilter);
                setComposerOpen(true);
              }}>
                <SakuraFlower /> {reviewDraft ? "Riprendi la mini-recensione pubblica" : "A cosa stai pensando?"}
              </button>}
              <form hidden={!composerOpen} className="sk-community-composer" onSubmit={(event) => {
                event.preventDefault();
                void publishCommunityPost();
              }}>
                <div className="sk-community-composer-entry">
                  <div className="sk-community-composer-avatar" aria-hidden="true">
                    {avatar ? <img src={avatar} alt="" /> : <SakuraFlower />}
                  </div>
                  <div>
                    <h2><label htmlFor="community-post-text">{reviewDraft ? "Mini-recensione pubblica" : pollDraft !== undefined ? "Domanda del sondaggio" : "A cosa stai pensando?"}</label></h2>
                    {reviewDraft && <p className="sk-muted">{reviewDraft.title} · Visibile nella Community dopo la pubblicazione.</p>}
                    <textarea
                      ref={postInput}
                      id="community-post-text"
                      value={communityPostText}
                      onChange={(event) => setCommunityPostText(event.target.value)}
                      placeholder="Condividi qualcosa con la Community…"
                      rows={2}
                      maxLength={1000}
                    />
                  </div>
                </div>
                <label className="sk-community-title-picker">Club del post
                  <select value={clubDraft} onChange={(event) => setClubDraft(event.target.value)}>
                    <option value="">Bacheca generale</option>
                    {communityClubs.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
                  </select>
                </label>
                {!reviewDraft && <button type="button" className="sk-sec-link" aria-expanded={pollDraft !== undefined}
                  onClick={() => setPollDraft((current) => current === undefined ? "" : undefined)}>
                  {pollDraft === undefined ? "Aggiungi sondaggio" : "Rimuovi sondaggio"}
                </button>}
                {!reviewDraft && pollDraft !== undefined && <label className="sk-community-title-picker">Opzioni del sondaggio
                  <textarea className="sk-area" rows={4} maxLength={404} value={pollDraft} onChange={(event) => setPollDraft(event.target.value)}
                    placeholder="Da 2 a 4 opzioni, una per riga" />
                </label>}
                {!reviewDraft && shareablePostDramas.length > 0 && <label className="sk-community-title-picker">
                  Associa un drama dalla raccolta
                  <select value={postDramaId} onChange={(event) => setPostDramaId(event.target.value)}>
                    <option value="">Nessun drama associato</option>
                    {shareablePostDramas.map((drama) => <option key={drama.id} value={drama.id}>{drama.title}</option>)}
                  </select>
                </label>}
                <div className="sk-community-composer-actions">
                  <label className="sk-community-photo">
                    <span aria-hidden="true">📷</span> Foto
                    <input type="file" accept="image/*" onChange={handleCommunityPostImage} />
                  </label>
                  <label className="sk-community-spoiler">
                    <input type="checkbox" checked={communityPostSpoiler} onChange={(event) => setCommunityPostSpoiler(event.target.checked)} />
                    Spoiler
                  </label>
                  {reviewDraft && <button type="button" className="sk-sec-link" onClick={async () => {
                    if ((communityPostText.trim() || communityPostImage) && !await confirmAction("Eliminare la bozza della mini-recensione pubblica?")) return;
                    setReviewDraft(undefined);
                    setCommunityPostText("");
                    setCommunityPostImage("");
                    setCommunityPostSpoiler(false);
                    setCommunityPostSpoilerEpisode("");
                    setComposerOpen(false);
                  }}>Annulla recensione</button>}
                  <button type="button" className="sk-sec-link" onClick={() => setComposerOpen(false)}>Chiudi</button>
                  <button type="submit" className="sk-community-publish" disabled={communityPostLoading || (!communityPostText.trim() && (Boolean(reviewDraft) || pollDraft !== undefined || !communityPostImage))}>
                    {communityPostLoading ? "Pubblicazione…" : "Pubblica"}
                  </button>
                </div>
                {communityPostSpoiler && (
                  <input
                    type="text"
                    value={communityPostSpoilerEpisode}
                    onChange={(e) => setCommunityPostSpoilerEpisode(e.target.value)}
                    aria-label="Episodio dello spoiler"
                    placeholder="Episodio (facoltativo, es. episodio 8)"
                    style={{ width: "100%", boxSizing: "border-box", marginTop: "10px", padding: "11px", borderRadius: "12px", border: "1px solid #efd0dc", background: "#fffafd", color: "#34212a", font: "inherit" }}
                  />
                )}
                {communityPostImage && (
                  <div style={{ marginTop: "12px" }}>
                    <img src={communityPostImage} alt="Anteprima del post" style={{ width: "100%", maxHeight: "260px", objectFit: "contain", borderRadius: "14px", background: "#fce8ef" }} />
                    <button type="button" onClick={() => setCommunityPostImage("")} style={{ border: 0, background: "transparent", color: "#c02655", padding: "8px 0", cursor: "pointer", fontWeight: 700 }}>Rimuovi foto</button>
                  </div>
                )}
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
                visiblePosts.map((post) => (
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
                  onClick={() => setRevealedCommunityPostIds((old) => [...old, post.id])}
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
                  {post.text && <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", margin: "0 0 12px", lineHeight: 1.5 }}>{post.text}</p>}
                  {post.poll && <CommunityPoll question={post.text} options={post.poll.options} votes={post.pollVotes} uid={user.uid}
                    onVote={async (option) => {
                      const response = await dbFetch(`/communityPosts/${post.id}/pollVotes/${user.uid}.json`, {
                        method: "PUT",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify(option),
                      });
                      if (!response.ok) throw new Error("Voto non salvato");
                      setCommunityPosts((current) => current.map((item) => item.id === post.id ?
                        { ...item, pollVotes: { ...item.pollVotes, [user.uid]: option } } : item));
                    }} />}
                  {post.imageUrl && (
                    <img src={post.imageUrl} alt="Foto del post" style={{ width: "100%", maxHeight: "420px", objectFit: "contain", borderRadius: "14px", background: "#fce8ef", marginBottom: "10px" }} />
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
                        onClick={() => setOpenCommunityComments((current) => current === post.id ? null : post.id)}
                      >
                        Commenta ({Object.keys(post.comments || {}).length})
                      </button>
                      <button type="button" aria-pressed={preferences.saved.includes(post.id)}
                        onClick={() => toggleCommunityPreference("saved", post.id)}>{preferences.saved.includes(post.id) ? "Salvato" : "Salva"}</button>
                      <button type="button" onClick={() => void shareCommunityPost(post)}>Condividi</button>
                    </div>
                    <div id={`community-comments-${post.id}`} hidden={openCommunityComments !== post.id || (post.spoiler && !revealedCommunityPostIds.includes(post.id))}>
                      {Object.values(post.comments || {}).filter((comment) => !preferences.hidden.includes(comment.authorUid)).sort((a, b) => a.createdAt - b.createdAt).map((comment) => (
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
                              setCommunityReplyTarget((current) => ({ ...current, [post.id]: comment.id }));
                              setCommunityCommentDrafts((old) => ({ ...old, [post.id]: `@${comment.nick} ${old[post.id] || ""}`.slice(0, 500) }));
                              document.getElementById(`comment-draft-${post.id}`)?.focus();
                            }}>Rispondi</button>
                            {comment.authorUid !== user.uid && <button type="button" className="sk-sec-link sk-community-reply"
                              onClick={() => openCommunityReport({ uid: comment.authorUid, id: comment.id, text: comment.text, kind: "post-comment", postId: post.id })}>
                              Segnala commento
                            </button>}
                            <p style={{ margin: "3px 0 0", fontSize: "0.84rem", whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{comment.text}</p>
                          </div>
                        </div>
                      ))}
                      <div style={{ display: "flex", gap: "8px", marginTop: "12px" }}>
                        <input
                          id={`comment-draft-${post.id}`}
                          aria-label="Scrivi un commento"
                          value={communityCommentDrafts[post.id] || ""}
                          onChange={(e) => setCommunityCommentDrafts((old) => ({ ...old, [post.id]: e.target.value }))}
                          placeholder="Scrivi un commento..."
                          maxLength={500}
                          style={{ flex: 1, minWidth: 0, border: "1px solid #efd0dc", borderRadius: "12px", padding: "10px", background: "#fffafd", color: "#34212a" }}
                        />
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
                  {visibleInbox.map((item) => (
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
                  {preferences.hidden.map((uid, index) => {
                    const name = communityUsers.find((fan) => fan.uid === uid)?.nick ||
                      communityPosts.find((post) => post.authorUid === uid)?.nick || `Utente ${index + 1}`;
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
                  onClick={() => setFollowBoxTab((prev) => (prev === "followers" ? null : "followers"))}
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
                  onClick={() => setFollowBoxTab((prev) => (prev === "following" ? null : "following"))}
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
                visibleFans.map((u) => {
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
      )}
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
                    {myDramas.map((d) => (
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

              <button
                className="sk-btn-main"
                onClick={() => {
                  const chosen = myDramas.find((x) => x.id === (storyDramaId || myDramas[0]?.id)) || myDramas[0];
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
