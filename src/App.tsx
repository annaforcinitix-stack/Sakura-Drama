import { useState, useEffect, useRef } from "react";
import "./App.css";

type Provider = { provider_name: string; logo_path: string; };
type CastMember = {
  id?: number;
  name: string;
  profile_path: string;
  knownFor?: string;
};
type ReviewItem = { author: string; content: string; rating?: number; };
type Drama = { id: number; title: string; country: string; episodes: number; image: string; backdrop?: string; firstAir?: string; nextAirDate?: string; nextEpNum?: number; description: string; score?: string; providers?: Provider[]; watchLink?: string; trailerKey?: string; cast?: CastMember[]; reviews?: ReviewItem[]; similar?: Drama[]; };
type Prog = { watched: number; watchedList?: number[]; rating: number; mood?: string; note: string; favorite: boolean; watchlist: boolean; paused?: boolean; folders?: string[]; };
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
  unreadCount?: number;
};

type StoryItem = { dramaId: number; dramaTitle: string; dramaImage: string; epText: string; caption: string; createdAt: number; };
type CommunityComment = {
  id: string;
  authorUid: string;
  nick: string;
  avatar: string;
  text: string;
  createdAt: number;
};

type CommunityPost = {
  id: string;
  authorUid: string;
  nick: string;
  avatar: string;
  text: string;
  imageUrl: string;
  spoiler?: boolean;
  spoilerEpisode?: string;
  createdAt: number;
  likes?: Record<string, boolean>;
  comments?: Record<string, CommunityComment>;
};

const emptyP: Prog = { watched: 0, watchedList: [], rating: 0, mood: "", note: "", favorite: false, watchlist: false, paused: false, folders: [] };
const TMDB_KEY = "aa42ad4e52389dea86cb075582175d0d";
const FB_KEY = "AIzaSyAHtuJf_D12AycygcMEcoQcKvpYF89nPFA";
const getTmdb = () => "https://" + ["api", "themoviedb", "org"].join(".") + "/3";
const getImg = (path: string, size = "w342") => (path ? "https://" + ["image", "tmdb", "org"].join(".") + "/t/p/" + size + path : "");
const getChatDb = () => "https://" + ["sakura-drama-chat-default-rtdb", "firebaseio", "com"].join(".");
const getAuthApi = () => "https://" + ["identitytoolkit", "googleapis", "com"].join(".") + "/v1";

const MOOD_TAGS = ["😭 Ho pianto", "😱 Colpo di scena", "💔 Second Lead", "🔥 Capolavoro", "🥰 Dolcissimo", "😂 Divertentissimo"];

const ICONIC_OSTS = [
  { drama: "Lovely Runner", song: "Sudden Shower — ECLIPSE", query: "Lovely Runner Sudden Shower ECLIPSE OST" },
  { drama: "Goblin", song: "Stay With Me — Chanyeol & Punch", query: "Goblin Stay With Me Chanyeol Punch OST" },
  { drama: "Queen of Tears", song: "Love You With All My Heart — Crush", query: "Queen of Tears Love You With All My Heart Crush OST" },
  { drama: "Crash Landing on You", song: "Here I Am Again — Baek Yerin", query: "Crash Landing on You Here I Am Again Baek Yerin OST" },
  { drama: "Descendants of the Sun", song: "Always — Yoon Mirae", query: "Descendants of the Sun Always Yoon Mirae OST" },
  { drama: "True Beauty", song: "Starlight — Chani (SF9)", query: "True Beauty Starlight Chani OST" }
];

const countryLabel = (arr: string[]) => {
  if (!arr || !arr.length) return "Asia";
  const c = arr[0];
  if (c === "KR") return "Corea del Sud";
  if (c === "CN") return "Cina";
  if (c === "JP") return "Giappone";
  if (c === "TH") return "Thailandia";
  if (c === "TW") return "Taiwan";
  return c;
};
function App() {
  const [nav, setNav] = useState<"Discover" | "Watch" | "Lists" | "Calendar" | "Community" | "Profile">("Discover");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [trending, setTrending] = useState<Drama[]>([]);
  const [heroIndex, setHeroIndex] = useState(0);

useEffect(() => {
  if (nav !== "Discover" || trending.length < 2) return;

  const timer = window.setInterval(() => {
    setHeroIndex((current) => (current + 1) % Math.min(trending.length, 5));
  }, 6000);

  return () => window.clearInterval(timer);
}, [trending, nav]);
  const [trailers, setTrailers] = useState<Drama[]>([]);
  const [latest, setLatest] = useState<Drama[]>([]);
  const [onAirShows, setOnAirShows] = useState<Drama[]>([]);
  const [selectedCalDay, setSelectedCalDay] = useState<number>(0);
  const [romanceRow, setRomanceRow] = useState<Drama[]>([]);
  const [crimeRow, setCrimeRow] = useState<Drama[]>([]);
  const [webResults, setWebResults] = useState<Drama[]>([]);
  const [actorResults, setActorResults] = useState<CastMember[]>([]);
  const [errMsg, setErrMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const [showSettings, setShowSettings] = useState(false);
  const [fGenre, setFGenre] = useState("");
  const [fCountry, setFCountry] = useState("KR");
  const [fSeason, setFSeason] = useState("");
  const [fStatus, setFStatus] = useState("");
  const [fProvider, setFProvider] = useState("");
  const [fYear, setFYear] = useState("");
  const [fSort, setFSort] = useState("popularity.desc");

  const [selected, setSelected] = useState<Drama | null>(null);
  const [selectedActor, setSelectedActor] = useState<{ name: string; photo: string; works: Drama[] } | null>(null);
  const [lastActor, setLastActor] = useState<{ name: string; photo: string; works: Drama[] } | null>(null);
  const [showImport, setShowImport] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [bulkText, setBulkText] = useState("");
  const [backupText, setBackupText] = useState("");

  const [user, setUser] = useState<UserAcc | null>(() => JSON.parse(localStorage.getItem("sakura_user_acc") || "null"));
  const isDeletingAccount = useRef(false);
  const profileSyncInFlight = useRef<Promise<void> | null>(null);
  const [profileReady, setProfileReady] = useState(!user);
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
  const [chatEp, setChatEp] = useState("Generale");
  const [chatSpoiler, setChatSpoiler] = useState(false);
  const [revealedIds, setRevealedIds] = useState<string[]>([]);

  const [folders, setFolders] = useState<string[]>(() => JSON.parse(localStorage.getItem("sakura_v3_folders") || '["Top Drama","BL","ANIME"]'));
  
     const [activeFolder, setActiveFolder] = useState("");
  
  
  const [listSearch, setListSearch] = useState("");
  const [newFolder, setNewFolder] = useState("");
  const [editLists, setEditLists] = useState(false);
  const [myDramas, setMyDramas] = useState<Drama[]>(() => JSON.parse(localStorage.getItem("sakura_v3_dramas") || "[]"));
  const [tracker, setTracker] = useState<Record<number, Prog>>(() => JSON.parse(localStorage.getItem("sakura_v3_prog") || "{}"));

  const [followingUids, setFollowingUids] = useState<string[]>(() => JSON.parse(localStorage.getItem("sakura_following") || "[]"));
  const [secretFolders, setSecretFolders] = useState<string[]>(() => JSON.parse(localStorage.getItem("sakura_secret_folders") || "[]"));
  const [communityView, setCommunityView] = useState<"feed" | "messages" | "fans">("feed");
  const [openCommunityComments, setOpenCommunityComments] = useState<string | null>(null);
  const communityHeader = useRef<HTMLHeadingElement>(null);
  const [communityUsers, setCommunityUsers] = useState<any[]>([]);
  const [communityPosts, setCommunityPosts] = useState<CommunityPost[]>([]);
const [communityPostText, setCommunityPostText] = useState("");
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
  
  const [installPrompt, setInstallPrompt] = useState<any>(null);

const [activePrivateConversation, setActivePrivateConversation] = useState<string | null>(null);
  const [privateInbox, setPrivateInbox] = useState<PrivateInboxItem[]>([]);
const [privateInboxLoading, setPrivateInboxLoading] = useState(false);
const [privateMessages, setPrivateMessages] = useState<PrivateMessage[]>([]);
const [privateMessageText, setPrivateMessageText] = useState("");
const [privateChatLoading, setPrivateChatLoading] = useState(false);
const [privateChatTarget, setPrivateChatTarget] = useState<any | null>(null);
   const [introMusicEnabled, setIntroMusicEnabled] = useState(() => localStorage.getItem("sakura_intro_music") !== "off");
  const introAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const handler = (e: any) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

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

  if (loadedProfileUid.current === user.uid) return;

  let cancelled = false;
  setProfileReady(false);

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
      setTracker(cloud?.tracker || {});
      setFolders(cloud?.folders || ["Top Drama", "BL", "ANIME"]);
      setSecretFolders(cloud?.secretFolders || []);
      setFollowingUids(cloud?.followingUids || []);
      setIsPrivateProfile(
        typeof cloud?.isPrivate === "boolean"
          ? cloud.isPrivate
          : false
      );

      loadedProfileUid.current = user.uid;
      setProfileReady(true);
    } catch (error) {
      console.error("Errore caricamento profilo iniziale:", error);
    }
  };

  loadInitialProfile();

  return () => {
    cancelled = true;
  };
}, [user]);
  

useEffect(() => {
  if (!user || !profileReady || isDeletingAccount.current) return;

  const t = window.setTimeout(async () => {
    try {
      if (isDeletingAccount.current) return;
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
        tracker,
        folders,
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
} finally {
  if (profileSyncInFlight.current === syncTask) {
    profileSyncInFlight.current = null;
  }
}
           } catch (error) {
        console.error("Errore sincronizzazione profilo:", error);
    }
    
  }, 1000);

  return () => window.clearTimeout(t);
}, [
  myDramas,
  tracker,
  folders,
  secretFolders,
  followingUids,
  isPrivateProfile,
  avatar,
  cover,
  myStory,
      user,
    profileReady
  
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
    if (cloud.tracker) setTracker(cloud.tracker);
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
  setTracker({});
  setFolders(["Top Drama", "BL", "ANIME"]);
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

  if (!window.confirm("Vuoi eliminare il tuo account Firebase e tutti i dati cloud associati?")) {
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
  if (!user || !target?.uid || target.uid === user.uid) return;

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
    setPrivateMessages(messages.sort((a, b) => a.time - b.time));

  } catch (error) {
    console.error(error);
    alert("Non riesco ad aprire la chat privata.");
  } finally {
    setPrivateChatLoading(false);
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

        if (!chatResponse.ok) return { ...item, unreadCount: 0 };

        const chat = await chatResponse.json();
        const messages = Object.values(chat?.messages || {}) as PrivateMessage[];

        const unreadCount = messages.filter(
          (message) =>
            message.uid !== user.uid &&
            message.time > (item.lastReadAt || 0)
        ).length;

        return { ...item, unreadCount };
      })
    );

    setPrivateInbox(updatedItems);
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
          if (v && typeof v === "object") merged[k] = { ...(merged[k] || {}), ...v, uid: k };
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
  
const loadCommunityPosts = async () => {
  if (!user) {
    setCommunityPosts([]);
    return;
  }

  try {
    const response = await dbFetch("/communityPosts.json");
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

    posts.sort((a, b) => b.createdAt - a.createdAt);
    setCommunityPosts(posts);
  } catch (error) {
    console.error("Errore caricamento post:", error);
    setCommunityPosts([]);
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

  if (!text && !communityPostImage) {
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
    setCommunityPostImage("");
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

        const likes = { ...(item.likes || {}) };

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
    const comment = {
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

    await loadCommunityPosts();
  } catch (error) {
    console.error(error);
    alert("Non è stato possibile inviare il commento.");
  }
};
  const deleteCommunityPost = async (post: CommunityPost) => {
  if (!user || post.authorUid !== user.uid) return;

  const confirmed = window.confirm(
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

  const reorderFolders = (fromName: string, toName: string) => {
    if (!fromName || !toName || fromName === toName) return;
    setFolders((prev) => {
      const fromIdx = prev.indexOf(fromName);
      const toIdx = prev.indexOf(toName);
      if (fromIdx === -1 || toIdx === -1) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(fromIdx, 1);
      copy.splice(toIdx, 0, moved);
      return copy;
    });
  };

  const getP = (id: number) => tracker[id] || emptyP;
  const setP = (id: number, ch: Partial<Prog>) => setTracker((prev) => ({ ...prev, [id]: { ...getP(id), ...ch } }));

  const toggleEpisode = (d: Drama, epNum: number) => {
    const p = getP(d.id);
    const list = p.watchedList && p.watchedList.length > 0 ? [...p.watchedList] : Array.from({ length: p.watched }, (_, i) => i + 1);
    const nextList = list.includes(epNum) ? list.filter((n) => n !== epNum) : [...list, epNum].sort((a, b) => a - b);
    setP(d.id, { watchedList: nextList, watched: nextList.length, watchlist: false });
  };

  const markUpToEpisode = (d: Drama, maxEp: number) => {
    const nextList = Array.from({ length: maxEp }, (_, i) => i + 1);
    setP(d.id, { watchedList: nextList, watched: nextList.length, watchlist: false });
  };

  const addEp = (d: Drama) => {
    const cur = getP(d.id).watched;
    if (cur < d.episodes) toggleEpisode(d, cur + 1);
  };

  const toggleFolder = (id: number, folderName: string) => {
    const cur = getP(id).folders || [];
    const next = cur.includes(folderName) ? cur.filter((f) => f !== folderName) : [...cur, folderName];
    setP(id, { folders: next });
  };

  const createFolder = () => {
    const name = newFolder.trim();
    if (name && !folders.includes(name)) { setFolders([...folders, name]); setActiveFolder(name); }
    setNewFolder("");
  };

  const renameFolder = (oldName: string) => {
    const nextName = window.prompt("Nuovo nome collezione:", oldName)?.trim();
    if (!nextName || nextName === oldName || folders.includes(nextName)) return;
    setFolders((prev) => prev.map((f) => (f === oldName ? nextName : f)));
    if (activeFolder === oldName) setActiveFolder(nextName);
  };

  

const loadChat = async (dramaId: number) => {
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
}, [user, selected?.id]);
  
  
  

  
const sendChat = async () => {
  if (!user) {
    alert("Accedi o registrati per scrivere nella discussione.");
    return;
  }

  if (!selected || !chatText.trim()) return;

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

    setChatText("");
    setChatSpoiler(false);
    loadChat(selected.id);
  } catch (error) {
    console.error("Errore invio commento:", error);
    alert("Non è stato possibile inviare il commento. Riprova.");
  }
};
  
  
 

const reportChatMessage = async (m: ChatMsg) => {
  if (!user) {
    alert("Accedi per segnalare un commento.");
    return;
  }

  if (m.uid === user.uid) return;

  const reason = window.prompt(
    "Perché vuoi segnalare questo commento? (Spam, Offensivo, Spoiler, Altro)"
  );

  if (!reason) return;

  const reportId =
    Date.now().toString(36) +
    "_" +
    Math.random().toString(36).slice(2);

  try {
    const response = await dbFetch(
      "/reports/" + user.uid + "/" + reportId + ".json",
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reporterUid: user.uid,
          reporterNick: user.nick,
          reportedUid: m.uid || "",
          dramaId: selected?.id,
          messageId: m.id,
          messageText: m.text,
          reason,
          createdAt: Date.now(),
          status: "pending"
        })
      }
    );

    if (!response.ok) throw new Error("Invio segnalazione non riuscito.");

    alert("Segnalazione inviata. Grazie per averci aiutato.");
  } catch (error) {
    console.error("Errore invio segnalazione:", error);
    alert("Non è stato possibile inviare la segnalazione.");
  }
};
  
  
  const openStoryCreator = () => {
    setStoryDramaId(myDramas[0]?.id || 0);
    setStoryCustomImg("");
    setShowStoryCreator(true);
  };

  const hasOwnStory = myStory && Date.now() - myStory.createdAt < 86400000;

  const showCommunityView = (view: typeof communityView) => {
    setCommunityView(view);
    window.requestAnimationFrame(() => {
      communityHeader.current?.scrollIntoView({ block: "start" });
      communityHeader.current?.focus({ preventScroll: true });
    });
  };

    useEffect(() => {
    const isSubOpen = !!(selected || selectedActor || viewingStory || showStoryCreator || viewingProfile || showSettings || showImport || showPrivacy || nav !== "Discover" || query || fGenre || fSeason || fStatus || fProvider || fYear || fSort !== "popularity.desc");
    if (isSubOpen) {
      window.history.pushState({ sakuraNav: true }, "");
    }
  }, [selected, selectedActor, viewingStory, showStoryCreator, viewingProfile, showSettings, showImport, showPrivacy, nav, communityView, query, fGenre, fSeason, fStatus, fProvider, fYear, fSort]);

  useEffect(() => {
    const onBack = () => {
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
      if (query || fGenre || fSeason || fStatus || fProvider || fYear || fSort !== "popularity.desc") {
        setQuery(""); setFGenre(""); setFSeason(""); setFStatus(""); setFProvider(""); setFYear(""); setFSort("popularity.desc");
        applyDiscover(1, fCountry, "", "", "", "", "", "popularity.desc");
        return;
      }
      if (nav === "Lists") { setNav("Profile"); return; }
      if (nav !== "Discover") { setNav("Discover"); return; }
    };
    window.addEventListener("popstate", onBack);
    return () => window.removeEventListener("popstate", onBack);
  }, [viewingStory, showStoryCreator, selected, selectedActor, lastActor, viewingProfile, showSettings, showImport, showPrivacy, nav, communityView, query, fGenre, fSeason, fStatus, fProvider, fYear, fSort, fCountry]);

  const mapTmdb = (items: any[]): Drama[] => items.map((s: any) => ({
    id: s.id,
    title: s.name || s.original_name,
    country: countryLabel(s.origin_country),
    episodes: 16,
    image: getImg(s.poster_path),
    backdrop: getImg(s.backdrop_path || s.poster_path, "w780"),
    firstAir: s.first_air_date || "",
    description: s.overview || "Trama non disponibile.",
    score: s.vote_average ? Number(s.vote_average).toFixed(1) : ""
  }));

  const loadOnAirSchedule = async () => {
    try {
      const url = getTmdb() + "/discover/tv?api_key=" + TMDB_KEY + "&language=en-US&with_origin_country=KR|JP|CN|TH&with_status=0&sort_by=popularity.desc&first_air_date.gte=2025-01-01";
      const res = await fetch(url);
      if (!res.ok) return;
      const data = await res.json();
      const baseList = mapTmdb((data.results || []).filter((x: any) => x.poster_path).slice(0, 14));
      const detailed: Drama[] = [];
      for (const item of baseList) {
        try {
          const dRes = await fetch(getTmdb() + "/tv/" + item.id + "?api_key=" + TMDB_KEY + "&language=it-IT");
          if (dRes.ok) {
            const det = await dRes.json();
            detailed.push({
              ...item,
              episodes: det.number_of_episodes || 16,
              nextAirDate: det.next_episode_to_air?.air_date || det.last_episode_to_air?.air_date || item.firstAir,
              nextEpNum: det.next_episode_to_air?.episode_number || det.last_episode_to_air?.episode_number || 1
            });
          } else {
            detailed.push(item);
          }
        } catch { detailed.push(item); }
      }
      setOnAirShows(detailed);
    } catch {}
  };

  const loadTrailersRow = async (items: Drama[]) => {
    const picks = items.slice(0, 8);
    const withVid: Drama[] = [];
    for (const d of picks) {
      try {
        const res = await fetch(getTmdb() + "/tv/" + d.id + "/videos?api_key=" + TMDB_KEY);
        if (res.ok) {
          const data = await res.json();
          const tr = (data.results || []).find((v: any) => v.site === "YouTube" && (v.type === "Trailer" || v.type === "Teaser"));
          if (tr) withVid.push({ ...d, trailerKey: tr.key });
        }
      } catch {}
    }
    if (withVid.length > 0) setTrailers(withVid);
  };

  const loadCategoryRows = (countries: string, isAnime = false) => {
    const genreRule = isAnime ? "&with_genres=16" : "&without_genres=10764,10767,10763,16,99";
    const rndPage = Math.floor(Math.random() * 4) + 1;
    const base = getTmdb() + "/discover/tv?api_key=" + TMDB_KEY + "&language=en-US&with_origin_country=" + countries + genreRule;
    fetch(base + "&sort_by=first_air_date.desc&first_air_date.lte=2026-12-31&vote_count.gte=2")
      .then((r) => r.json())
      .then((d) => setLatest(mapTmdb((d.results || []).filter((x: any) => x.poster_path).slice(0, 12))))
      .catch(() => {});
    fetch(base + (isAnime ? `&sort_by=popularity.desc&with_genres=16,10749&page=${rndPage}` : `&sort_by=popularity.desc&with_genres=10749&first_air_date.gte=2019-01-01&vote_count.gte=15&page=${rndPage}`))
      .then((r) => r.json())
      .then((d) => setRomanceRow(mapTmdb((d.results || []).filter((x: any) => x.poster_path).slice(0, 10))))
      .catch(() => {});
    fetch(base + (isAnime ? `&sort_by=popularity.desc&with_genres=16,10759&page=${rndPage}` : `&sort_by=popularity.desc&with_genres=80,9648&first_air_date.gte=2019-01-01&vote_count.gte=15&page=${rndPage}`))
      .then((r) => r.json())
      .then((d) => setCrimeRow(mapTmdb((d.results || []).filter((x: any) => x.poster_path).slice(0, 10))))
      .catch(() => {});
  };

  const applyDiscover = async (pageNum = 1, customCountry = fCountry, customGenre = fGenre, customStatus = fStatus, customProv = fProvider, customYear = fYear, customSeason = fSeason, customSort = fSort) => {
    setPage(pageNum); setLoading(true); setErrMsg("");
    if (query.trim().length >= 2) {
  try {
    const searchTerm = encodeURIComponent(query.trim());

    const [tvRes, peopleRes] = await Promise.all([
      fetch(getTmdb() + "/search/tv?api_key=" + TMDB_KEY + "&language=en-US&query=" + searchTerm),
      fetch(getTmdb() + "/search/person?api_key=" + TMDB_KEY + "&language=en-US&query=" + searchTerm)
    ]);

    const [tvData, peopleData] = await Promise.all([
      tvRes.json(),
      peopleRes.json()
    ]);

    setWebResults(
      mapTmdb((tvData.results || []).filter((x: any) => x.poster_path))
    );

    setActorResults(
  (peopleData.results || [])
  .filter((x: any) => x.known_for_department === "Acting" && x.profile_path)
  .sort((a: any, b: any) => {
  const scoreA =
    (a.popularity || 0) * 5 +
    (a.known_for || []).reduce(
      (sum: number, work: any) => sum + (work.vote_count || 0) / 100,
      0
    );
  const scoreB =
    (b.popularity || 0) * 5 +
    (b.known_for || []).reduce(
      (sum: number, work: any) => sum + (work.vote_count || 0) / 100,
      0
    );
  return scoreB - scoreA;
})
      
  
  
  .slice(0, 12)
    .map((x: any) => ({
      id: x.id,
      name: x.name,
      profile_path: x.profile_path,
      knownFor: (x.known_for || [])
        .map((work: any) => work.name || work.title)
        .filter(Boolean)
        .slice(0, 2)
        .join(" · ")
    }))
);
    
    
  } catch {
    setErrMsg("Errore durante la ricerca.");
  }

  setLoading(false);
  return;
}

setActorResults([]);
    
    const isAnime = customCountry === "ANIME";
    const countries = isAnime ? "JP|CN" : (customCountry || "KR|CN|JP|TH|TW");
    let params = isAnime
      ? `sort_by=${customSort}&with_origin_country=${countries}&with_genres=16`
      : `sort_by=${customSort}&with_origin_country=${countries}&without_genres=10764,10767,10763,16,10751,99`;
    if (!customYear && !customSeason && !customGenre && !customStatus && !customProv) {
      params += `&first_air_date.gte=2018-01-01&vote_count.gte=40`;
    }
    if (customGenre) params += isAnime ? `&with_genres=16,${customGenre}` : `&with_genres=${customGenre}`;
    if (customStatus) params += `&with_status=${customStatus}`;
    if (customProv === "344") {
      params += `&with_watch_providers=344&watch_region=US`;
    } else if (customProv) {
      params += `&with_watch_providers=${customProv}&watch_region=IT`;
    }
    const yr = customYear || (customSeason ? "2026" : "");
    if (customSeason === "winter" && yr) params += `&first_air_date.gte=${yr}-01-01&first_air_date.lte=${yr}-03-31`;
    else if (customSeason === "spring" && yr) params += `&first_air_date.gte=${yr}-04-01&first_air_date.lte=${yr}-06-30`;
    else if (customSeason === "summer" && yr) params += `&first_air_date.gte=${yr}-07-01&first_air_date.lte=${yr}-09-30`;
    else if (customSeason === "fall" && yr) params += `&first_air_date.gte=${yr}-10-01&first_air_date.lte=${yr}-12-31`;
    else {
      if (customYear === "2026") params += `&first_air_date_year=2026`;
      if (customYear === "2025") params += `&first_air_date_year=2025`;
      if (customYear === "2024") params += `&first_air_date_year=2024`;
      if (customYear === "2023") params += `&first_air_date_year=2023`;
      if (customYear === "2022") params += `&first_air_date_year=2022`;
      if (customYear === "2020-2021") params += `&first_air_date.gte=2020-01-01&first_air_date.lte=2021-12-31`;
      if (customYear === "2010s") params += `&first_air_date.gte=2010-01-01&first_air_date.lte=2019-12-31`;
      if (customYear === "2000s") params += `&first_air_date.gte=2000-01-01&first_air_date.lte=2009-12-31`;
    }
    try {
      const url = getTmdb() + "/discover/tv?api_key=" + TMDB_KEY + "&language=en-US&page=" + pageNum + "&" + params;
      const res = await fetch(url);
      const data = await res.json();
      if (data.status_message) { setErrMsg(data.status_message); setLoading(false); return; }
      const mapped = mapTmdb((data.results || []).filter((x: any) => x.poster_path));
      setWebResults((prev) => (pageNum === 1 ? mapped : [...prev, ...mapped]));
      if (pageNum === 1 && !customGenre && !customSeason && !customStatus && !customProv && !customYear && customSort === "popularity.desc") {
        setTrending(mapped.slice(0, 10));
        loadCategoryRows(countries, isAnime);
        loadTrailersRow(mapped);
      }
    } catch { setErrMsg("Errore di rete nel caricamento TMDb."); }
    setLoading(false);
  };

  useEffect(() => {
  if (!user) return;

  applyDiscover(1, "KR", "", "", "", "", "", "popularity.desc");
  loadOnAirSchedule();
}, [user]);

useEffect(() => {
  if (user) {
    loadCommunity();
    loadCommunityPosts();
  } else {
    setCommunityUsers([]);
    setCommunityPosts([]);
  }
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
        fetch(getTmdb() + "/tv/" + d.id + "?api_key=" + TMDB_KEY + "&language=it-IT"),
        fetch(getTmdb() + "/tv/" + d.id + "/watch/providers?api_key=" + TMDB_KEY),
        fetch(getTmdb() + "/tv/" + d.id + "/videos?api_key=" + TMDB_KEY),
        fetch(getTmdb() + "/tv/" + d.id + "/credits?api_key=" + TMDB_KEY),
        fetch(getTmdb() + "/tv/" + d.id + "/reviews?api_key=" + TMDB_KEY),
        fetch(getTmdb() + "/tv/" + d.id + "/recommendations?api_key=" + TMDB_KEY + "&language=en-US")
      ]);
      let next: any = { ...d };
      if (detRes.ok) {
        const det = await detRes.json();
        next.episodes = det.number_of_episodes || d.episodes || 16;
        if (det.overview && det.overview.trim()) {
          next.description = det.overview;
        } else if (next.description && next.description !== "Trama non disponibile.") {
          next.description = await translateToIt(next.description);
        }
        if (det.backdrop_path) next.backdrop = getImg(det.backdrop_path, "w780");
        if (det.vote_average) next.score = Number(det.vote_average).toFixed(1);
      }
      if (provRes.ok) {
        const prov = await provRes.json();
        const it = prov.results?.IT;
        if (it) { next.providers = it.flatrate || it.free || []; next.watchLink = it.link || ""; }
      }
      if (vidRes.ok) {
        const vid = await vidRes.json();
        const tr = (vid.results || []).find((v: any) => v.site === "YouTube" && (v.type === "Trailer" || v.type === "Teaser"));
        if (tr) next.trailerKey = tr.key;
      }
      if (credRes.ok) {
        const cred = await credRes.json();
        next.cast = (cred.cast || []).slice(0, 6).map((c: any) => ({ id: c.id, name: c.name, profile_path: c.profile_path }));
      }
      if (revRes.ok) {
        const rev = await revRes.json();
        next.reviews = (rev.results || []).slice(0, 3).map((r: any) => ({ author: r.author, content: r.content, rating: r.author_details?.rating }));
      }
      if (simRes.ok) {
        const sim = await simRes.json();
        next.similar = mapTmdb((sim.results || []).filter((x: any) => x.poster_path).slice(0, 8));
      }
      return next;
    } catch {}
    return d;
  };

  const openActor = async (actor: CastMember) => {
    if (!actor.id) return;
    setSelectedActor({ name: actor.name, photo: getImg(actor.profile_path, "w185"), works: [] });
    try {
      const res = await fetch(getTmdb() + "/person/" + actor.id + "/tv_credits?api_key=" + TMDB_KEY + "&language=en-US");
      if (res.ok) {
        const data = await res.json();
        const unique = Array.from(new Map((data.cast || []).filter((x: any) => x.poster_path).map((x: any) => [x.id, x])).values());
        setSelectedActor({ name: actor.name, photo: getImg(actor.profile_path, "w185"), works: mapTmdb(unique).slice(0, 24) });
      }
    } catch {}
  };

  const openDrama = async (d: Drama, keepActor = false) => {
    if (!keepActor) setLastActor(null);
    setSelected(d);
    setChatEp("Generale");
    setChatSpoiler(false);
    setRevealedIds([]);
    loadChat(d.id);
    const full = await enrichDrama(d);
    setSelected((curr) => (curr?.id === d.id ? full : curr));
    setMyDramas((prev) => prev.map((x) => (x.id === d.id ? full : x)));
  };

  const addToCatalog = async (d: Drama) => {
    const full = await enrichDrama(d);
    if (!myDramas.some((x) => x.id === full.id)) setMyDramas((prev) => [full, ...prev]);
    setP(full.id, { watchlist: true });
    setNav("Watch");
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
            const base = mapTmdb([det])[0];
            const full = await enrichDrama(base);
            fetched.push(full);
            continue;
          }
        }
        if (line.startsWith("http")) continue;
        const cleanTitle = line.replace(/^\d+[\.\)\-\s]+/, "").split("|")[0].trim();
        if (cleanTitle.length < 2) continue;
        const url = getTmdb() + "/search/tv?api_key=" + TMDB_KEY + "&language=en-US&query=" + encodeURIComponent(cleanTitle);
        const res = await fetch(url);
        const data = await res.json();
        if (data.results && data.results.length > 0) {
          const base = mapTmdb([data.results[0]])[0];
          if (myDramas.some((x) => x.id === base.id) || fetched.some((x) => x.id === base.id)) continue;
          const full = await enrichDrama(base);
          fetched.push(full);
        }
      } catch {}
    }
    setMyDramas((prev) => [...fetched, ...prev]);
    setBulkText(""); setShowImport(false); setLoading(false); setNav("Lists");
  };

  const exportBackup = () => {
    const payload = JSON.stringify({ myDramas, tracker, folders, secretFolders });
    setBackupText(payload);
    navigator.clipboard?.writeText(payload);
    alert("Backup copiato negli appunti!");
  };

  const restoreBackup = () => {
    try {
      const data = JSON.parse(backupText);
      if (data.myDramas) setMyDramas(data.myDramas);
      if (data.tracker) setTracker(data.tracker);
      if (data.folders) setFolders(data.folders);
      if (data.secretFolders) setSecretFolders(data.secretFolders);
      alert("Lista ripristinata!");
      setBackupText("");
    } catch { alert("Codice backup non valido."); }
  };

  const shareApp = () => {
    const link = "https://" + ["sakura-drama-tv", "vercel", "app"].join(".") + "/";
    if (navigator.share) {
      navigator.share({ title: "SAKURA K-DRAMA", text: "Vieni a commentare i K-Drama e gli Anime con me su SAKURA K-DRAMA!", url: link });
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
    const upNext = myDramas.filter((d) => !getP(d.id).paused && ((getP(d.id).watched > 0 && getP(d.id).watched < d.episodes) || (getP(d.id).watchlist && getP(d.id).watched === 0)));
  const totEp = myDramas.reduce((s, d) => s + getP(d.id).watched, 0);
  const doneCount = myDramas.filter((d) => getP(d.id).watched === d.episodes).length;
  const hasCustomFilter = !!(query || fGenre || fSeason || fStatus || fProvider || fYear || fSort !== "popularity.desc");

  

  const folderDramas = myDramas.filter((d) => {
    const p = getP(d.id);
    if (listSearch.trim() && !d.title.toLowerCase().includes(listSearch.trim().toLowerCase())) return false;
    if (activeFolder === "Watchlist") return true;
    if (activeFolder === "Preferiti") return p.favorite;
    if (activeFolder === "Completati") return p.watched === d.episodes;
    if (activeFolder === "In pausa") return p.paused;
    return (p.folders || []).includes(activeFolder);
  });

  const pickRandomDrama = () => {
    if (!folderDramas.length) return;
    const rnd = folderDramas[Math.floor(Math.random() * folderDramas.length)];
    openDrama(rnd);
  };

  const calDays = Array.from({ length: 7 }, (_, i) => {
    const dt = new Date();
    dt.setDate(dt.getDate() + i);
    const iso = dt.toISOString().slice(0, 10);
    const dayName = dt.toLocaleDateString("it-IT", { weekday: "long" }).toUpperCase();
    const dayLabel = dt.toLocaleDateString("it-IT", { day: "numeric", month: "long" });
    return { idx: i, iso, dayName, dayLabel, weekday: dt.getDay() };
  });

  const activeCalObj = calDays[selectedCalDay] || calDays[0];
  const dayShows = onAirShows.filter((s) => {
    if (s.nextAirDate === activeCalObj.iso) return true;
    if (s.nextAirDate) {
      const dObj = new Date(s.nextAirDate + "T12:00:00");
      return dObj.getDay() === activeCalObj.weekday;
    }
    return false;
  });

  const selectBoxStyle = {
    width: "100%",
    background: "#fdf6f8",
    color: "#1f171b",
    border: "1px solid #efd0dc",
    borderRadius: "10px",
    padding: "9px 10px",
    fontSize: "0.78rem",
    fontWeight: 700,
    outline: "none"
  } as const;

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
            src="/image_148bab52.jpg"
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
          <main className="sk-app">
        <div className="sk-splash" onClick={introMusicEnabled ? playIntroSound : undefined}>
          
      
        <div className="sk-splash-logo">
          <img
  src="/image_148bab52.jpg"
  alt="Sakura Universe"
  style={{
    width: "62px",
    height: "62px",
    objectFit: "cover",
    borderRadius: "16px"
  }}
/>
          <h1>SAKURA UNIVERSE</h1>
          <div className="sk-splash-bar" /></div>
          <button
  type="button"
  onClick={(e) => {
    e.stopPropagation();
    setIntroMusicEnabled((enabled) => !enabled);
  }}
  style={{
    position: "absolute",
    bottom: "38px",
    border: "1px solid #cdb5c5",
    borderRadius: "24px",
    padding: "9px 18px",
    background: "#fffaf7cc",
    color: "#69485f",
    fontSize: "13px",
    cursor: "pointer"
  }}
>
  {introMusicEnabled ? "♫ Musica attiva · Disattiva" : "♫ Musica disattivata · Attiva"}
</button>
      
      </div>

      {nav === "Discover" && (
        <>
          <div className="sk-top-bar">
            <div className="sk-brand-pill">
              <div className="sk-brand-dot" style={{ background: "#ffffff", border: "1.5px solid #f0cbd8" }}>
              <img
  src="/image_148bab52.jpg"
  alt="Sakura Universe"
  style={{
    width: "27px",
    height: "27px",
    objectFit: "cover",
    borderRadius: "8px"
  }}
/>
              </div>
              <strong className="sakura-logo-title">
  SAKURA UNIVERSE
</strong>
            </div>
            <button className="sk-icon-btn" onClick={() => setNav("Calendar")} title="Calendario On Air">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
            </button>
          </div>
                        {!hasCustomFilter && trending.length > 0 && (() => {
            const slideCount = Math.min(trending.length, 5);
            const activeSlide = heroIndex % slideCount;
            const heroDrama = trending[activeSlide];

            return (
              <section
                className="sk-hero-banner"
                style={{
                  position: "relative",
                  minHeight: "360px",
                  borderRadius: "28px",
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "flex-end",
                  padding: "24px 20px 18px",
                  backgroundImage: `linear-gradient(180deg, rgba(48, 12, 29, 0.12) 0%, rgba(48, 12, 29, 0.62) 52%, rgba(48, 12, 29, 0.96) 100%), url("${heroDrama.backdrop || heroDrama.image}")`,
                  backgroundSize: "cover",
                  backgroundPosition: "center top",
                  boxShadow: "0 18px 38px rgba(136, 19, 55, 0.22)",
                  cursor: "pointer"
                }}
                onClick={() => openDrama(heroDrama)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    openDrama(heroDrama);
                  }
                }}
              >
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", zIndex: 2 }}>
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      padding: "5px 12px",
                      borderRadius: "999px",
                      background: "rgba(159, 18, 57, 0.88)",
                      border: "1px solid rgba(255, 228, 236, 0.35)",
                      color: "#fff1f5",
                      fontSize: "11px",
                      fontWeight: 700,
                      letterSpacing: "0.04em",
                      marginBottom: "10px"
                    }}
                  >
                    🌸 #{activeSlide + 1} nel tuo universo
                  </span>

                  <h2
                    style={{
                      margin: "0 0 8px",
                      fontSize: "27px",
                      lineHeight: 1.12,
                      fontWeight: 800,
                      color: "#ffffff",
                      textShadow: "0 4px 16px rgba(0, 0, 0, 0.45)"
                    }}
                  >
                    {heroDrama.title}
                  </h2>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexWrap: "wrap",
                      gap: "8px",
                      fontSize: "12.5px",
                      fontWeight: 600,
                      color: "#ffe4ec",
                      marginBottom: "16px"
                    }}
                  >
                    <span
                      style={{
                        background: "rgba(255, 255, 255, 0.16)",
                        padding: "2px 8px",
                        borderRadius: "8px",
                        color: "#ffffff"
                      }}
                    >
                      ★ {heroDrama.score || "Nuovo"}
                    </span>
                    <span>•</span>
                    <span>{heroDrama.country || "Asia"}</span>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "10px",
                      width: "100%",
                      maxWidth: "320px",
                      marginBottom: "16px"
                    }}
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openDrama(heroDrama);
                      }}
                      style={{
                        flex: 1,
                        height: "44px",
                        borderRadius: "14px",
                        border: "none",
                        background: "#fff1f5",
                        color: "#881337",
                        fontWeight: 800,
                        fontSize: "14px",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "6px",
                        boxShadow: "0 8px 20px rgba(0, 0, 0, 0.25)",
                        cursor: "pointer"
                      }}
                    >
                      ▶ Scopri la storia
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openDrama(heroDrama);
                      }}
                      style={{
                        width: "48px",
                        height: "44px",
                        borderRadius: "14px",
                        border: "1px solid rgba(255, 228, 236, 0.4)",
                        background: "rgba(255, 255, 255, 0.16)",
                        color: "#ffffff",
                        fontWeight: 800,
                        fontSize: "20px",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        backdropFilter: "blur(8px)",
                        cursor: "pointer"
                      }}
                      title="Aggiungi alla lista"
                    >
                      +
                    </button>
                  </div>

                  <div
                    className="sk-hero-dots"
                    style={{ position: "static", display: "flex", justifyContent: "center", gap: "6px" }}
                  >
                    {trending.slice(0, 5).map((d, index) => (
                      <span
                        key={d.id}
                        className={index === activeSlide ? "active" : ""}
                        onClick={(e) => {
                          e.stopPropagation();
                          setHeroIndex(index);
                        }}
                        style={{ cursor: "pointer" }}
                      />
                    ))}
                  </div>
                </div>
              </section>
            );
          })()}
          
          
<div
  className="sk-search-bar"
  style={{
    margin: "16px 0",
    display: "flex",
    width: "100%",
    minWidth: 0,
    boxSizing: "border-box",
  }}
>
  <svg
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    style={{ flexShrink: 0 }}
  >
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-4-4" />
  </svg>

  <input
    type="search"
    placeholder="Cerca drama, anime e attori..."
    value={query}
    onChange={(e) => setQuery(e.target.value)}
    onKeyDown={(e) => {
      if (e.key === "Enter") applyDiscover(1);
    }}
    style={{
      display: "block",
      flex: "1 1 0",
      width: "100%",
      minWidth: 0,
      padding: "8px",
      pointerEvents: "auto",
    }}
  />

  <button
    type="button"
    className="sk-btn-main"
    style={{ flexShrink: 0 }}
    onClick={() => applyDiscover(1)}
  >
    Cerca
  </button>
</div>
   
<div style={{
  margin: "8px 0 12px",
  padding: "4px 2px"
}}>
  <h2 style={{
    margin: 0,
    color: "#8c1d40",
    fontSize: "1.12rem",
    fontWeight: 900,
    letterSpacing: "-0.02em"
  }}>
    Esplora il tuo universo 🌸
  </h2>
  <p style={{
    margin: "4px 0 0",
    color: "#9b7181",
    fontSize: "0.76rem",
    fontWeight: 600
  }}>
    Scegli la tua prossima storia da scoprire
  </p>
</div>
          
                        <div style={{ marginTop: "8px", marginBottom: "14px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                  <strong style={{ fontSize: "0.95rem", color: "#581128" }}>Regioni</strong>
                  <button
                    type="button"
                    onClick={() => {
                      setFCountry(""); setQuery(""); setFGenre(""); setFSeason("");
                      setFStatus(""); setFProvider(""); setFYear("");
                      applyDiscover(1, "", "", "", "", "", "", fSort);
                    }}
                    style={{ background: "none", border: "none", color: "#be185d", fontSize: "0.78rem", fontWeight: 700, cursor: "pointer" }}
                  >
                    Tutte le regioni
                  </button>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "10px", marginBottom: "10px" }}>
                  {[
                    { id: "KR", label: "Corea del Sud", sub: "K-Drama", bg: "linear-gradient(135deg, #9f1239 0%, #e11d48 100%)" },
                    { id: "CN", label: "Cina", sub: "C-Drama", bg: "linear-gradient(135deg, #be185d 0%, #f43f5e 100%)" },
                    { id: "JP", label: "Giappone", sub: "J-Drama", bg: "linear-gradient(135deg, #c2410c 0%, #fb7185 100%)" },
                    { id: "TH|TW", label: "BL & Thailandia", sub: "Thai & Taiwan", bg: "linear-gradient(135deg, #86198f 0%, #db2777 100%)" }
                  ].map((reg) => {
                    const isActive = fCountry === reg.id && !hasCustomFilter;
                    return (
                      <button
                        key={reg.id}
                        type="button"
                        onClick={() => {
                          setFCountry(reg.id); setQuery(""); setFGenre(""); setFSeason("");
                          setFStatus(""); setFProvider(""); setFYear("");
                          applyDiscover(1, reg.id, "", "", "", "", "", fSort);
                        }}
                        style={{
                          background: reg.bg,
                          border: isActive ? "2.5px solid #4c0519" : "1px solid rgba(255,255,255,0.25)",
                          borderRadius: "16px",
                          padding: "14px 12px",
                          textAlign: "left",
                          color: "#ffffff",
                          boxShadow: isActive ? "0 8px 18px rgba(159, 18, 57, 0.32)" : "0 4px 12px rgba(159, 18, 57, 0.14)",
                          cursor: "pointer",
                          position: "relative",
                          overflow: "hidden"
                        }}
                      >
                        <span style={{ display: "block", fontSize: "0.92rem", fontWeight: 800, lineHeight: 1.2 }}>
                          {reg.label}
                        </span>
                        <span style={{ display: "block", fontSize: "0.72rem", opacity: 0.88, marginTop: "3px", fontWeight: 600 }}>
                          {reg.sub}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="sk-pills" style={{ marginBottom: "14px" }}>
                  {[
                    { id: "ANIME", label: "🌸 ANIME" },
                    { id: "", label: "✨ TUTTI I TITOLI" }
                  ].map((c) => (
                    <button
                      key={c.label}
                      className={`sk-pill ${fCountry === c.id && !hasCustomFilter ? "active" : ""}`}
                      onClick={() => {
                        setFCountry(c.id); setQuery(""); setFGenre(""); setFSeason("");
                        setFStatus(""); setFProvider(""); setFYear("");
                        applyDiscover(1, c.id, "", "", "", "", "", fSort);
                      }}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                  <strong style={{ fontSize: "0.95rem", color: "#581128" }}>Generi</strong>
                </div>
                <div style={{ display: "flex", gap: "8px", overflowX: "auto", paddingBottom: "4px" }}>
                  {[
                    { id: "35", label: "Commedia romantica" },
                    { id: "18", label: "Drama" },
                    { id: "10765", label: "Fantasia & Sci-Fi" },
                    { id: "80", label: "Crime & Mistero" },
                    { id: "10759", label: "Azione" }
                  ].map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => {
                        setFCountry(""); setQuery(""); setFGenre(g.id); setFSeason("");
                        setFStatus(""); setFProvider(""); setFYear("");
                        applyDiscover(1, "", g.id, "", "", "", "", fSort);
                      }}
                      style={{
                        flexShrink: 0,
                        padding: "11px 16px",
                        borderRadius: "14px",
                        border: fGenre === g.id ? "1.5px solid #9f1239" : "1px solid #f0cbd8",
                        background: fGenre === g.id ? "#9f1239" : "#fff5f8",
                        color: fGenre === g.id ? "#ffffff" : "#6b1530",
                        fontSize: "0.82rem",
                        fontWeight: 700,
                        cursor: "pointer"
                      }}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>
          
                    <details className="sk-filter-panel">
  <summary className="sk-filter-trigger">
    <span>🌸 Filtri e ricerca avanzata</span>
    <span className="sk-filter-trigger-label">Apri ▾</span>
  </summary>
  <div className="sk-filter-content">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
              <strong style={{ fontSize: "0.82rem", letterSpacing: "0.05em", color: "#e63973" }}>RICERCA AVANZATA & CATALOGO</strong>
              {hasCustomFilter && (
                <button
                  onClick={() => { setQuery(""); setFGenre(""); setFSeason(""); setFStatus(""); setFProvider(""); setFYear(""); setFSort("popularity.desc"); applyDiscover(1, fCountry, "", "", "", "", "", "popularity.desc"); }}
                  style={{ background: "none", border: "none", color: "#7a5c68", fontSize: "0.74rem", fontWeight: 800, cursor: "pointer" }}
                >
                  Azzera
                </button>
              )}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", marginBottom: "10px" }}>
              <select style={selectBoxStyle} value={fGenre} onChange={(e) => setFGenre(e.target.value)}>
                <option value="">Generi: Tutti</option>
                <option value="10749">Romantico</option>
                <option value="18">Dramma</option>
                <option value="35">Commedia</option>
                <option value="10759">Azione & Avventura</option>
                <option value="9648">Mistero</option>
                <option value="80">Crime</option>
                <option value="10765">Fantasy</option>
              </select>

              <select style={selectBoxStyle} value={fSeason} onChange={(e) => setFSeason(e.target.value)}>
                <option value="">Stagioni: Tutte</option>
                <option value="winter">Inverno (Gen–Mar)</option>
                <option value="spring">Primavera (Apr–Giu)</option>
                <option value="summer">Estate (Lug–Set)</option>
                <option value="fall">Autunno (Ott–Dic)</option>
              </select>

              <select style={selectBoxStyle} value={fYear} onChange={(e) => setFYear(e.target.value)}>
                <option value="">Anno: Tutti</option>
                <option value="2026">2026</option>
                <option value="2025">2025</option>
                <option value="2024">2024</option>
                <option value="2023">2023</option>
                <option value="2022">2022</option>
                <option value="2020-2021">2020–2021</option>
                <option value="2010s">2010–2019</option>
                <option value="2000s">2000–2009</option>
              </select>

              <select style={selectBoxStyle} value={fCountry} onChange={(e) => setFCountry(e.target.value)}>
                <option value="KR">Tipo: K-Drama</option>
                <option value="ANIME">Tipo: Anime</option>
                <option value="TH|TW">Tipo: BL & Thai</option>
                <option value="CN">Tipo: C-Drama</option>
                <option value="JP">Tipo: J-Drama</option>
                <option value="">Tipo: Tutti</option>
              </select>

              <select style={selectBoxStyle} value={fStatus} onChange={(e) => setFStatus(e.target.value)}>
                <option value="">Stato: Tutti</option>
                <option value="0">In corso (On Air)</option>
                <option value="3">Terminata</option>
              </select>

              <select style={selectBoxStyle} value={fProvider} onChange={(e) => setFProvider(e.target.value)}>
                <option value="">Dove vedere: Tutte</option>
                <option value="8">Netflix</option>
                <option value="344">Rakuten Viki</option>
                <option value="119">Prime Video</option>
                <option value="337">Disney+</option>
              </select>

              <select style={selectBoxStyle} value={fSort} onChange={(e) => setFSort(e.target.value)}>
                <option value="popularity.desc">Ordine: Popolarità</option>
                <option value="first_air_date.desc">Ordine: Più recenti</option>
                <option value="vote_average.desc">Ordine: Voto più alto</option>
              </select>

              <input
                style={selectBoxStyle}
                placeholder="Cerca titolo..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>

            <button className="sk-btn-main" style={{ padding: "10px", borderRadius: "12px", fontSize: "0.86rem" }} onClick={() => applyDiscover(1)}>
              🔍 Cerca nel Catalogo
            </button>
          </div>
                      </details>
                    {!hasCustomFilter && trending.length > 0 && (
            <>
              


              
              <div className="sk-sec-bar">
  <div><h2>🌸 In primo piano</h2><p>Poster da collezione · I più amati</p></div>
</div>
              
              <div className="sk-editorial-row">
                {trending.slice(0, 8).map((d) => (
                  <div className="sk-editorial-card" key={d.id} onClick={() => openDrama(d)}>
                    <img src={d.image || d.backdrop} alt={d.title} />
                    <div className="sk-editorial-title-row">
                      <h3>{d.title}</h3>
                      <span className="sk-editorial-year">{d.firstAir ? d.firstAir.slice(0, 4) : "2026"}</span>
                    </div>
                    <div className="sk-editorial-meta">
                      <span>country</span><span>{d.country}</span>
                      <span>rating</span><span>{d.score ? `★ ${d.score} / 10` : "SERIE"}</span>
                      <span>episodes</span><span>{d.episodes} EPISODES</span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {!hasCustomFilter && latest.length > 0 && (
            <>
              <div className="sk-sec-bar">
                <div><h2>Nuove Uscite</h2><p>Gli ultimi episodi e debutti disponibili</p></div>
              </div>
              <div className="sk-carousel">
                {latest.map((d) => (
                  <div className="sk-poster" key={d.id} onClick={() => openDrama(d)}>
                    <img src={d.image} alt={d.title} />
                  </div>
                ))}
              </div>
            </>
          )}

          {!hasCustomFilter && romanceRow.length > 0 && (
            <>
              <div className="sk-sec-bar">
                <div><h2>Romantico</h2><p>Titoli popolari in Romantico</p></div>
                <span className="sk-sec-link" onClick={() => { setFGenre("10749"); applyDiscover(1, fCountry, "10749", fStatus, fProvider, fYear, fSeason, fSort); }}>Vedi tutto</span>
              </div>
              <div className="sk-carousel">
                {romanceRow.map((d) => (
                  <div className="sk-poster" key={d.id} onClick={() => openDrama(d)}>
                    <img src={d.image} alt={d.title} />
                  </div>
                ))}
              </div>
            </>
          )}

          {!hasCustomFilter && crimeRow.length > 0 && (
            <>
              <div className="sk-sec-bar">
                <div><h2>{fCountry === "ANIME" ? "Azione & Avventura" : "Crime & Mistero"}</h2><p>I titoli più seguiti del genere</p></div>
                <span className="sk-sec-link" onClick={() => { const g = fCountry === "ANIME" ? "10759" : "80"; setFGenre(g); applyDiscover(1, fCountry, g, fStatus, fProvider, fYear, fSeason, fSort); }}>Vedi tutto</span>
              </div>
              <div className="sk-carousel">
                {crimeRow.map((d) => (
                  <div className="sk-poster" key={d.id} onClick={() => openDrama(d)}>
                    <img src={d.image} alt={d.title} />
                  </div>
                ))}
              </div>
            </>
          )}

          {!hasCustomFilter && trailers.length > 0 && (
            <>
              <div className="sk-sec-bar">
                <div><h2>Trailer Ufficiali</h2><p>Guarda le anteprime video</p></div>
              </div>
              <div className="sk-wide-row">
                {trailers.map((d) => (
                  <a key={d.id} href={"https://" + ["www", "youtube", "com"].join(".") + "/watch?v=" + d.trailerKey} target="_blank" rel="noreferrer" className="sk-wide-card" style={{ textDecoration: "none" }}>
                    <img src={d.backdrop || d.image} alt={d.title} />
                    <div className="sk-play-badge">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="#ffffff"><polygon points="6 4 20 12 6 20 6 4"/></svg>
                    </div>
                    <div className="sk-wide-grad">
                      <h3>{d.title}</h3>
                      <span>Guarda il trailer su YouTube</span>
                    </div>
                  </a>
                ))}
              </div>
            </>
          )}

          {!hasCustomFilter && (
            <>
              <div className="sk-sec-bar">
                <div><h2>Colonne Sonore (OST)</h2><p>Le migliori tracce dei K-Drama</p></div>
              </div>
              <div className="sk-card" style={{ padding: "8px 12px", borderRadius: "24px", marginBottom: "18px" }}>
                {ICONIC_OSTS.map((ost, idx) => (
                  <a
                    key={ost.song}
                    href={"https://" + ["www", "youtube", "com"].join(".") + "/results?search_query=" + encodeURIComponent(ost.query)}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "10px",
                      padding: "10px 4px",
                      borderBottom: idx < ICONIC_OSTS.length - 1 ? "1px solid #f7e4ec" : "none",
                      textDecoration: "none"
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
                      <div style={{ width: "36px", height: "36px", borderRadius: "12px", background: "linear-gradient(135deg, #e63973, #ff85a1)", color: "#ffffff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: "0.85rem", flexShrink: 0 }}>
                        ♪
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <strong style={{ display: "block", fontSize: "0.84rem", color: "#1f171b", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{ost.song}</strong>
                        <span style={{ display: "block", fontSize: "0.72rem", fontWeight: 700, color: "#7a5c68" }}>{ost.drama}</span>
                      </div>
                    </div>
                    <span style={{ width: "28px", height: "28px", borderRadius: "50%", background: "#fce8ef", color: "#e63973", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.7rem", flexShrink: 0 }}>▶</span>
                  </a>
                ))}
              </div>
            </>
          )}

          {hasCustomFilter && (
            <>
              <div className="sk-sec-bar">
                <div>
  <h2>{query ? `Risultati per "${query}"` : "Catalogo Filtrato"}</h2>
  <p>
    {webResults.length} titoli trovati
    {query.trim().length >= 2 && ` · ${actorResults.length} attori trovati`}
  </p>
</div>
                <span className="sk-sec-link" onClick={() => { setQuery(""); setFGenre(""); setFSeason(""); setFStatus(""); setFProvider(""); setFYear(""); setFSort("popularity.desc"); applyDiscover(1, fCountry, "", "", "", "", "", "popularity.desc"); }}>Azzera filtri</span>
              </div>
              {errMsg && <p className="sk-muted" style={{ color: "#e63973" }}>{errMsg}</p>}
              {loading && <p className="sk-muted">Caricamento in corso...</p>}
              
{actorResults.length > 0 && (
  <div style={{ marginBottom: "18px" }}>
    <div className="sk-sec-bar">
      <div>
        <h2>Attori trovati</h2>
        <p>{actorResults.length} persone trovate</p>
      </div>
    </div>

    <div style={{
      display: "grid",
      gridTemplateColumns: "repeat(auto-fill, minmax(100px, 1fr))",
      gap: "12px"
    }}>
      {actorResults.map((actor) => (
        <div
          key={actor.id}
          onClick={() => openActor(actor)}
          style={{
            textAlign: "center",
            cursor: "pointer",
            minWidth: 0
          }}
        >
          <img
            src={getImg(actor.profile_path, "w185")}
            alt={actor.name}
            style={{
              width: "76px",
              height: "76px",
              borderRadius: "50%",
              objectFit: "cover",
              border: "2px solid #e63973"
            }}
          />
          <p style={{
            fontSize: "0.78rem",
            fontWeight: 800,
            marginTop: "6px"
          }}>
            {actor.name}
          </p>
                    {actor.knownFor && (
            <p style={{
              fontSize: "0.65rem",
              color: "#9b7181",
              marginTop: "3px",
              lineHeight: 1.3
            }}>
              {actor.knownFor}
            </p>
          )}
        </div>
      ))}
    </div>
  </div>
)}
              
              <div>
                {webResults.map((d) => (
                  <article className="sk-row" key={d.id} onClick={() => openDrama(d)}>
                    {d.image ? <img className="sk-thumb" src={d.image} alt={d.title} /> : <div className="sk-thumb" style={{ background: "#fce8ef" }} />}
                    <div className="sk-info">
                      <h3>{d.title}</h3>
                      <p>{d.country} {d.firstAir ? `· ${d.firstAir.slice(0, 4)}` : ""} {d.score ? `· ★ ${d.score}` : ""}</p>
                    </div>
                    <button className="sk-add-pill" onClick={(e) => { e.stopPropagation(); addToCatalog(d); }}>+ Lista</button>
                  </article>
                ))}
              </div>
              {!query && webResults.length > 0 && (
                <button className="sk-btn-main" style={{ marginTop: "10px" }} onClick={() => applyDiscover(page + 1)}>
                  {loading ? "Carico..." : "Carica altri titoli"}
                </button>
              )}
            </>
          )}
        </>
      )}
            {nav === "Watch" && (
        <>
          <header className="sk-header">
            <h1>Vedere</h1>
            <button className="sk-add-pill" onClick={() => setNav("Discover")}>+ Esplora</button>
          </header>

          {upNext.length === 0 ? (
            <div className="sk-card" style={{ textAlign: "center", padding: "28px 18px" }}>
              <h3 style={{ fontSize: "1rem", marginBottom: "6px" }}>Nessuna serie in visione</h3>
              <p className="sk-muted">Aggiungi un drama o un anime da Scopri per tenere traccia degli episodi visti.</p>
              <button className="sk-add-pill" onClick={() => setNav("Discover")}>Cerca titoli da vedere</button>
            </div>
          ) : (
            upNext.map((d) => {
              const p = getP(d.id);
              const pct = Math.round((p.watched / d.episodes) * 100);
              return (
                <article className="sk-row" key={d.id} onClick={() => openDrama(d)}>
                  {d.image ? <img className="sk-thumb" src={d.image} alt={d.title} /> : <div className="sk-thumb" style={{ background: "#fce8ef" }} />}
                  <div className="sk-info">
                    <h3>{d.title}</h3>
                    <p style={{ marginBottom: "6px" }}>Ep. {p.watched + 1} di {d.episodes} · {d.episodes - p.watched} rimasti</p>
                    <div style={{ height: "5px", background: "#fce8ef", borderRadius: "99px", overflow: "hidden" }}>
                      <div style={{ height: "100%", width: `${pct}%`, background: "#e63973" }} />
                    </div>
                  </div>
                  <button className="sk-add-pill" style={{ padding: "8px 12px" }} onClick={(e) => { e.stopPropagation(); addEp(d); }}>+1</button>
                </article>
              );
            })
          )}
        </>
      )}
            {nav === "Lists" && (
        <>
                       {!activeFolder ? (
                <>
                  <header className="sk-header">
                    <div>
                      <h1>Le mie liste</h1>
                      <p style={{ fontSize: "0.78rem", color: "#7a5c68", margin: "2px 0 0" }}>Scegli una raccolta o crea una nuova lista</p>
                    </div>
                    <button className="sk-add-pill" onClick={() => setEditLists(!editLists)}>
                      {editLists ? "Chiudi" : "+ Nuova lista"}
                    </button>
                  </header>

                  {editLists && (
                    <div className="sk-card" style={{ marginBottom: "14px" }}>
                      <div style={{ display: "flex", gap: "8px" }}>
                        <input
                          style={{ flex: 1, background: "#fdf6f8", color: "#1f171b", border: "1px solid #efd0dc", borderRadius: "99px", padding: "8px 14px", fontSize: "0.84rem", outline: "none" }}
                          placeholder="Nuova lista personale..."
                          value={newFolder}
                          onChange={(e) => setNewFolder(e.target.value)}
                        />
                        <button className="sk-add-pill" onClick={createFolder}>+ Crea</button>
                      </div>
                    </div>
                  )}

                  <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "12px", marginBottom: "22px" }}>
                    {["Watchlist", "Preferiti", "Completati", "In pausa", ...folders].map((f) => {
                      const isCustom = folders.includes(f);
                      const itemsInFolder = myDramas.filter((d) => {
                        const p = getP(d.id);
                        if (f === "Watchlist") return true;
                        if (f === "Preferiti") return p.favorite;
                        if (f === "Completati") return p.watched === d.episodes;
                        if (f === "In pausa") return p.paused;
                        return (p.folders || []).includes(f);
                      });
                      if (!isCustom && itemsInFolder.length === 0 && f !== "Watchlist" && f !== "Completati") return null;
                      const thumbs = itemsInFolder.slice(0, 3);

                      return (
                        <div
                          key={f}
                          className="sk-card"
                          style={{ padding: "12px", marginBottom: 0, cursor: "pointer", overflow: "hidden", borderRadius: "28px", border: "1px solid #f0cbd8", boxShadow: "0 6px 18px rgba(230, 57, 115, 0.08)" }}
                          onClick={() => { setActiveFolder(f); setListSearch(""); setEditLists(false); }}
                        >
                          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "5px", height: "80px", borderRadius: "18px", overflow: "hidden", background: "#fce8ef", marginBottom: "9px" }}>
                            {[0, 1, 2].map((idx) => (
                              <div key={idx} style={{ width: "100%", height: "100%", background: "#f8d7e3" }}>
                                {thumbs[idx]?.image && <img src={thumbs[idx].image} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />}
                              </div>
                            ))}
                          </div>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "4px" }}>
                            <div style={{ minWidth: 0 }}>
                              <strong style={{ display: "block", fontSize: "0.94rem", color: "#1f171b", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                {secretFolders.includes(f) ? "🔒 " : ""}{f}
                              </strong>
                              <span style={{ fontSize: "0.74rem", color: "#7a5c68", fontWeight: 700 }}>{itemsInFolder.length} titoli</span>
                            </div>
                            {isCustom && (
                              <div style={{ display: "flex", gap: "3px", flexShrink: 0 }} onClick={(e) => e.stopPropagation()}>
                                {folders.length > 1 && (
                                  <>
                                    <button onClick={() => { const i = folders.indexOf(f); if (i > 0) reorderFolders(f, folders[i - 1]); }} style={{ width: "22px", height: "22px", borderRadius: "50%", border: "1px solid #efd0dc", background: "#fdf6f8", color: "#e63973", fontSize: "0.65rem", fontWeight: 900, cursor: "pointer" }}>◀</button>
                                    <button onClick={() => { const i = folders.indexOf(f); if (i < folders.length - 1) reorderFolders(f, folders[i + 1]); }} style={{ width: "22px", height: "22px", borderRadius: "50%", border: "1px solid #efd0dc", background: "#fdf6f8", color: "#e63973", fontSize: "0.65rem", fontWeight: 900, cursor: "pointer" }}>▶</button>
                                  </>
                                )}
                                <button onClick={() => { if (window.confirm(`Vuoi eliminare la cartella "${f}"?`)) setFolders((prev) => prev.filter((item) => item !== f)); }} style={{ width: "22px", height: "22px", borderRadius: "50%", border: "1px solid #efd0dc", background: "#fff1f5", color: "#9f1239", fontSize: "0.65rem", cursor: "pointer" }}>🗑️</button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : (
                <>
                  <header className="sk-header">
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <button className="sk-icon-btn" onClick={() => setActiveFolder("")} title="Tutte le liste">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
                      </button>
                      <h1>{activeFolder}{secretFolders.includes(activeFolder) ? " 🔒" : ""}</h1>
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
              <div style={{ display: "flex", gap: "8px", marginBottom: !["Watchlist", "Preferiti", "Completati", "In pausa"].includes(activeFolder) ? "12px" : "0" }}>
                <input style={{ flex: 1, background: "#fdf6f8", color: "#1f171b", border: "1px solid #efd0dc", borderRadius: "99px", padding: "8px 14px", fontSize: "0.84rem", outline: "none" }} placeholder="Nuova lista personale..." value={newFolder} onChange={(e) => setNewFolder(e.target.value)} />
                <button className="sk-add-pill" onClick={createFolder}>+ Crea</button>
              </div>
              {!["Watchlist", "Preferiti", "Completati", "In pausa"].includes(activeFolder) && (
                <>
                  <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
                    <button onClick={() => toggleSecretFolder(activeFolder)} className={`sk-pill ${secretFolders.includes(activeFolder) ? "active" : ""}`} style={{ padding: "5px 12px", fontSize: "0.74rem" }}>
                      {secretFolders.includes(activeFolder) ? "🔒 Cartella Segreta (attiva)" : "🔓 Cartella Pubblica"}
                    </button>
                    <div style={{ display: "flex", gap: "10px" }}>
                      <button onClick={() => renameFolder(activeFolder)} style={{ background: "none", border: "none", color: "#e63973", fontSize: "0.75rem", fontWeight: 700, cursor: "pointer" }}>Rinomina</button>
                      <button onClick={() => { setFolders((prev) => prev.filter((x) => x !== activeFolder)); setActiveFolder("Watchlist"); }} style={{ background: "none", border: "none", color: "#dc2626", fontSize: "0.75rem", fontWeight: 700, cursor: "pointer" }}>Elimina</button>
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
          
        </>
      )}
            {nav === "Calendar" && (
        <>
          <header className="sk-header">
            <div>
              <h1>CALENDARIO ON AIR</h1>
              <span style={{ fontSize: "0.76rem", color: "#7a5c68", fontWeight: 700 }}>Drama & Anime in onda · {activeCalObj.dayLabel}</span>
            </div>
            <button className="sk-pill active" onClick={() => setSelectedCalDay(0)}>Oggi</button>
          </header>

          <div style={{ display: "flex", gap: "8px", overflowX: "auto", paddingBottom: "10px", marginBottom: "14px" }}>
            {calDays.map((c) => {
              const active = c.idx === selectedCalDay;
              return (
                <button
                  key={c.iso}
                  onClick={() => setSelectedCalDay(c.idx)}
                  style={{
                    minWidth: "106px",
                    padding: "10px 12px",
                    borderRadius: "14px",
                    border: active ? "none" : "1px solid #efd0dc",
                    background: active ? "linear-gradient(135deg, #e63973, #ff6b9d)" : "#ffffff",
                    color: active ? "#ffffff" : "#1f171b",
                    textAlign: "center",
                    cursor: "pointer",
                    flexShrink: 0,
                    boxShadow: active ? "0 6px 14px rgba(230, 57, 115, 0.25)" : "none"
                  }}
                >
                  <div style={{ fontSize: "0.72rem", fontWeight: 900, letterSpacing: "0.04em" }}>{c.dayName}</div>
                  <div style={{ fontSize: "0.74rem", fontWeight: 700, opacity: active ? 0.95 : 0.7 }}>{c.dayLabel}</div>
                </button>
              );
            })}
          </div>

          <div className="sk-card" style={{ padding: "12px", marginBottom: "18px", borderRadius: "22px" }}>
            {dayShows.length === 0 ? (
              <div style={{ textAlign: "center", padding: "18px 8px" }}>
                <p className="sk-muted" style={{ marginBottom: 0 }}>Nessuna uscita programmata trovata per {activeCalObj.dayName.toLowerCase()}.</p>
              </div>
            ) : (
              dayShows.map((d, idx) => (
                <div
                  key={d.id}
                  onClick={() => openDrama(d)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "10px",
                    padding: "10px 4px",
                    borderBottom: idx < dayShows.length - 1 ? "1px solid #f7e4ec" : "none",
                    cursor: "pointer"
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
                    {d.image && <img src={d.image} alt={d.title} style={{ width: "44px", height: "62px", borderRadius: "10px", objectFit: "cover", flexShrink: 0 }} />}
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: "0.7rem", fontWeight: 800, color: "#e63973" }}>{d.country} · {d.nextAirDate || activeCalObj.iso}</div>
                      <strong style={{ display: "block", fontSize: "0.88rem", color: "#1f171b", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{d.title}</strong>
                    </div>
                  </div>
                  <span style={{ background: "#fdf6f8", border: "1px solid #efd0dc", color: "#8c1d40", padding: "5px 10px", borderRadius: "99px", fontSize: "0.72rem", fontWeight: 800, flexShrink: 0 }}>
                    ▶ Episodio {d.nextEpNum || 1}
                  </span>
                </div>
              ))
            )}
          </div>

          <div className="sk-sec-bar">
            <div><h2>Prossime Uscite Stagionali</h2><p>I debutti più attesi del catalogo</p></div>
          </div>
          <div className="sk-carousel">
            {latest.map((d) => (
              <div className="sk-poster" key={d.id} onClick={() => openDrama(d)}>
                <img src={d.image} alt={d.title} />
              </div>
            ))}
          </div>
        </>
      )}
            {nav === "Profile" && (
        <>
          <div style={{ position: "relative", marginBottom: "56px" }}>
            <div style={{ height: "205px", borderRadius: "24px", overflow: "hidden", background: "linear-gradient(135deg, #ffd1e2, #ffeaf1)", position: "relative" }}>
              {cover && (
                <img
                  src={cover}
                  alt="Copertina"
                  style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: `center ${coverPos}` }}
                />
              )}
              <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to bottom, rgba(253,246,248,0) 52%, #fdf6f8 100%)", pointerEvents: "none" }} />
              <div style={{ position: "absolute", top: "12px", right: "12px", display: "flex", gap: "8px", zIndex: 2 }}>
                <button onClick={() => setShowSettings(true)} className="sk-icon-btn" style={{ width: "36px", height: "36px" }} title="Impostazioni">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
                </button>
              </div>
              <div style={{ position: "absolute", top: "12px", left: "12px", display: "flex", gap: "6px", zIndex: 2 }}>
                <label style={{ background: "rgba(255,255,255,0.92)", border: "1px solid #efd0dc", color: "#8c1d40", borderRadius: "99px", padding: "6px 12px", fontSize: "0.72rem", fontWeight: 800, cursor: "pointer" }}>
                  Cambia copertina
                  <input type="file" accept="image/*" style={{ display: "none" }} onChange={handleCoverUpload} />
                </label>
                {cover && (
                  <button
                    onClick={() => {
                      const next = coverPos === "50%" ? "15%" : coverPos === "15%" ? "85%" : "50%";
                      setCoverPos(next);
                      localStorage.setItem("sakura_cover_pos", next);
                    }}
                    style={{ background: "rgba(255,255,255,0.92)", border: "1px solid #efd0dc", color: "#e63973", borderRadius: "99px", padding: "6px 10px", fontSize: "0.72rem", fontWeight: 800, cursor: "pointer" }}
                  >
                    ↕ Sposta
                  </button>
                )}
              </div>
            </div>

            <div style={{ position: "absolute", bottom: "-46px", left: "50%", transform: "translateX(-50%)", zIndex: 3 }}>
              <div style={{ padding: "3px", borderRadius: "50%", background: "#efd0dc", boxShadow: "0 6px 20px rgba(230,57,115,0.28)" }}>
                {avatar.startsWith("data:") ? (
                  <img src={avatar} alt="Avatar" style={{ width: "86px", height: "86px", borderRadius: "50%", objectFit: "cover", border: "3px solid #ffffff", display: "block" }} />
                ) : (
                  <div style={{ width: "86px", height: "86px", borderRadius: "50%", background: "#ffffff", border: "3px solid #ffffff", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#e63973" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                  </div>
                )}
              </div>
            </div>
          </div>
          <div style={{ textAlign: "center", marginBottom: "14px" }}>
            <h2 style={{ fontSize: "1.28rem", fontWeight: 900, color: "#1f171b" }}>{user ? user.nick : (chatUser || "Fan K-Drama")}</h2>
            <p style={{ fontSize: "0.78rem", color: "#7a5c68", fontWeight: 600, marginBottom: "8px" }}>@{user ? user.nick.toLowerCase().replace(/\s+/g, "") : "sakurafan"}</p>
            <div style={{ display: "flex", justifyContent: "center", gap: "8px", flexWrap: "wrap" }}>
              <label className="sk-pill" style={{ padding: "6px 12px", fontSize: "0.74rem", cursor: "pointer" }}>
                📷 Cambia foto
                <input type="file" accept="image/*" style={{ display: "none" }} onChange={handleAvatarUpload} />
              </label>
              <button
                onClick={() => setIsPrivateProfile(!isPrivateProfile)}
                className={`sk-pill ${isPrivateProfile ? "active" : ""}`}
                style={{ padding: "6px 12px", fontSize: "0.74rem" }}
              >
                {isPrivateProfile ? "🔒 Privato" : "🌍 Pubblico"}
              </button>
            </div>
          </div>
          <div className="sk-card" style={{ padding: "14px", borderRadius: "22px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
              <span style={{ fontSize: "0.84rem", fontWeight: 800 }}>Livello {Math.max(1, Math.floor(totEp / 16) + 1)} · Sakura Fan</span>
              <span style={{ fontSize: "0.78rem", fontWeight: 800, color: "#e63973" }}>{totEp % 16}/16 ep.</span>
            </div>
            <div style={{ height: "6px", background: "#fce8ef", borderRadius: "99px", overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${Math.round(((totEp % 16) / 16) * 100)}%`, background: "#e63973" }} />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "8px", marginBottom: "18px" }}>
            <div className="sk-card" style={{ textAlign: "center", padding: "14px 6px", marginBottom: 0, borderRadius: "22px" }}>
              <strong style={{ display: "block", fontSize: "1.25rem", color: "#1f171b" }}>{totEp}</strong>
              <span style={{ fontSize: "0.72rem", color: "#7a5c68", fontWeight: 700 }}>Episodi</span>
            </div>
            <div className="sk-card" style={{ textAlign: "center", padding: "14px 6px", marginBottom: 0, borderRadius: "22px" }}>
              <strong style={{ display: "block", fontSize: "1.25rem", color: "#1f171b" }}>{doneCount}</strong>
              <span style={{ fontSize: "0.72rem", color: "#7a5c68", fontWeight: 700 }}>Completati</span>
            </div>
            <div className="sk-card" style={{ textAlign: "center", padding: "14px 6px", marginBottom: 0, borderRadius: "22px" }}>
              <strong style={{ display: "block", fontSize: "1.25rem", color: "#1f171b" }}>{totEp}h</strong>
              <span style={{ fontSize: "0.72rem", color: "#7a5c68", fontWeight: 700 }}>Tempo totale</span>
            </div>
          </div>

          <button type="button" className="sk-add-pill" onClick={() => { setActiveFolder(""); setNav("Lists"); }}>
            Le mie liste
          </button>
        </>
      )}

      {nav === "Community" && (
        <section className="sk-community" aria-labelledby="community-title">
          <header className="sk-community-header">
            {communityView !== "feed" && (
              <button type="button" className="sk-sec-link" onClick={() => showCommunityView("feed")}>‹ Community</button>
            )}
            <h1 id="community-title" ref={communityHeader} tabIndex={-1}>
              {communityView === "feed" && <span aria-hidden="true">🌸</span>}
              {communityView === "messages" ? "Messaggi privati" : communityView === "fans" ? "Scopri altri fan" : "Community"}
            </h1>
            {communityView === "feed" && (
              <button type="button" className="sk-icon-btn sk-community-messages" aria-label={privateInbox.some((item) => (item.unreadCount ?? 0) > 0) ? "Messaggi privati, ci sono messaggi non letti" : "Messaggi privati"} onClick={() => showCommunityView("messages")}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M21 11.5a8.5 8.5 0 0 1-12.4 7.6L4 20l.9-4.1A8.5 8.5 0 1 1 21 11.5Z" />
                </svg>
                {privateInbox.some((item) => (item.unreadCount ?? 0) > 0) && <span className="sk-community-unread" aria-hidden="true" />}
              </button>
            )}
          </header>

          {communityView === "feed" && (
            <>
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
                  {communityUsers.filter((fan) => fan.myStory && Date.now() - fan.myStory.createdAt < 86400000).map((fan) => (
                    <button
                      type="button"
                      className="sk-community-story"
                      key={fan.uid}
                      aria-label={`Storia di ${fan.nick}`}
                      onClick={() => setViewingStory({ uid: fan.uid, nick: fan.nick, avatar: fan.avatar, story: fan.myStory })}
                    >
                      <span className="sk-community-story-ring">
                        {fan.avatar ? <img src={fan.avatar} alt="" /> : fan.nick.slice(0, 1).toUpperCase()}
                      </span>
                      <span className="sk-community-story-name">{fan.nick}</span>
                    </button>
                  ))}
                </div>
              </section>
              <form className="sk-card sk-community-composer" onSubmit={(event) => {
                event.preventDefault();
                void publishCommunityPost();
              }}>
                <h2><label htmlFor="community-post-text">A cosa stai pensando?</label></h2>
                <textarea
                  id="community-post-text"
                  value={communityPostText}
                  onChange={(event) => setCommunityPostText(event.target.value)}
                  placeholder="Condividi qualcosa con la Community…"
                  maxLength={1000}
                />
                <div className="sk-community-composer-actions">
                  <label className="sk-community-photo">
                    <span aria-hidden="true">📷</span> Foto
                    <input type="file" accept="image/*" onChange={handleCommunityPostImage} />
                  </label>
                  <label className="sk-community-spoiler">
                    <input type="checkbox" checked={communityPostSpoiler} onChange={(event) => setCommunityPostSpoiler(event.target.checked)} />
                    Spoiler
                  </label>
                  <button type="submit" className="sk-community-publish" disabled={communityPostLoading || (!communityPostText.trim() && !communityPostImage)}>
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
                <h2>Bacheca</h2>
                <button type="button" className="sk-sec-link" onClick={loadCommunityPosts}>Aggiorna</button>
              </div>

              {communityPosts.length === 0 ? (
                <div className="sk-card" style={{ textAlign: "center", padding: "18px", borderRadius: "18px" }}>
                  <p className="sk-muted">Ancora nessun post. Inaugura tu la Bacheca! 🌸</p>
                </div>
              ) : (
                communityPosts.map((post) => (
                  <div className="sk-card sk-community-post" key={post.id} style={{ padding: "15px", borderRadius: "20px", marginBottom: "14px" }}>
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
                        <div style={{ fontSize: "0.7rem", color: "#9b7886" }}>{new Date(post.createdAt).toLocaleString("it-IT")}</div>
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
                  {post.text && <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", margin: "0 0 12px", lineHeight: 1.5 }}>{post.text}</p>}
                  {post.imageUrl && (
                    <img src={post.imageUrl} alt="Foto del post" style={{ width: "100%", maxHeight: "420px", objectFit: "contain", borderRadius: "14px", background: "#fce8ef", marginBottom: "10px" }} />
                  )}
                </>
              )}
                    {post.authorUid === user.uid && (
                      <button
                        type="button"
                        onClick={() => deleteCommunityPost(post)}
                        style={{
                          border: "1px solid #f0c4d2",
                          background: "#fff5f8",
                          color: "#c03963",
                          borderRadius: "10px",
                          padding: "8px 12px",
                          cursor: "pointer",
                          fontWeight: 700,
                          marginBottom: "8px"
                        }}
                      >
                        🗑️ Elimina post
                      </button>
                    )}
                    <div className="sk-community-post-actions">
                      <button type="button" aria-pressed={!!post.likes?.[user.uid]} onClick={() => toggleCommunityLike(post)}>
                        {post.likes?.[user.uid] ? "♥" : "♡"} {Object.values(post.likes || {}).filter(Boolean).length} Mi piace
                      </button>
                      <button
                        type="button"
                        aria-expanded={openCommunityComments === post.id}
                        aria-controls={`community-comments-${post.id}`}
                        onClick={() => setOpenCommunityComments((current) => current === post.id ? null : post.id)}
                      >
                        Commenta ({Object.keys(post.comments || {}).length})
                      </button>
                    </div>
                    <div id={`community-comments-${post.id}`} hidden={openCommunityComments !== post.id}>
                      {Object.values(post.comments || {}).sort((a, b) => a.createdAt - b.createdAt).map((comment) => (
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
                            <p style={{ margin: "3px 0 0", fontSize: "0.84rem", whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{comment.text}</p>
                          </div>
                        </div>
                      ))}
                      <div style={{ display: "flex", gap: "8px", marginTop: "12px" }}>
                        <input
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
                  </div>
                ))
              )}
              <button type="button" className="sk-community-discover" onClick={() => showCommunityView("fans")}>
                Scopri altri fan
              </button>
            </>
          )}

          {communityView === "messages" && (
            <div className="sk-card" style={{ padding: "14px", borderRadius: "22px", marginBottom: "14px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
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
              ) : privateInbox.length === 0 ? (
                <p className="sk-muted" style={{ fontSize: "0.82rem" }}>
                  Non hai ancora conversazioni. Puoi iniziare una chat dal profilo di un'altra persona.
                </p>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  {privateInbox.map((item) => (
                    <button
                      key={item.conversationId}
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
                      <strong style={{ fontSize: "0.85rem" }}>{item.otherNick}</strong>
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
                  ))}
                </div>
              )}
            </div>
          )}

          {communityView === "fans" && (
            <>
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
              {communityUsers.length === 0 ? (
                <div className="sk-card" style={{ textAlign: "center", padding: "16px", borderRadius: "22px" }}>
                  <p className="sk-muted">Nessun altro profilo attivo trovato al momento.</p>
                </div>
              ) : (
                communityUsers.map((u) => {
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
                  <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 800, color: "#8c1d40", marginBottom: "6px" }}>Collega a un drama o anime (opzionale):</label>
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
          <div className="sk-modal">
            <button className="sk-back-btn" onClick={() => setShowSettings(false)} title="Chiudi">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
            </button>
            <div style={{ paddingTop: "62px", marginBottom: "16px" }}>
              <h2 style={{ fontSize: "1.4rem", fontWeight: 900 }}>Impostazioni</h2>
            </div>

            <div className="sk-card">
              <strong style={{ display: "block", fontSize: "0.95rem", marginBottom: "8px" }}>Profilo e Account Cloud</strong>
              {user ? (
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: "0.84rem", fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis" }}>{user.email}</div>
                    <div style={{ fontSize: "0.74rem", color: "#16a34a", fontWeight: 700 }}>Sincronizzazione attiva</div>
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
                <span style={{ fontSize: "0.75rem", color: "#7a5c68" }}>Aggiungi più drama o anime contemporaneamente</span>
              </div>
            </div>

            <div className="sk-card">
              <strong style={{ display: "block", fontSize: "0.92rem", marginBottom: "6px" }}>Dati e Backup</strong>
              <button className="sk-add-pill" style={{ width: "100%", padding: "10px", marginBottom: "8px" }} onClick={exportBackup}>Copia Backup Lista</button>
              <button
                className="sk-pill"
                style={{ width: "100%", padding: "10px", marginBottom: "8px", color: "#e63973", borderColor: "#e63973" }}
                onClick={() => {
                  const cleaned = myDramas.filter((d) => d.image && !d.title.startsWith("http") && !/^\d+\./.test(d.title));
                  setMyDramas(cleaned);
                  alert(`Pulizia completata! Rimaste ${cleaned.length} serie valide.`);
                }}
              >
                Pulisci titoli importati male (senza foto)
              </button>
                              
                  
                               <button
                  className="sk-pill"
                  style={{ width: "100%", justifyContent: "center", marginTop: "8px", marginBottom: "8px", color: "#9f1239", borderColor: "#9f1239" }}
                  onClick={() => {
                    const wlCount = myDramas.filter((d) => (getP(d.id).watched || 0) === 0).length;
                    if (wlCount === 0) {
                      alert("La tua Watchlist è già vuota!");
                      return;
                    }
                    if (!window.confirm(`Vuoi cancellare tutti i ${wlCount} titoli dalla Watchlist? I Completati e le serie già iniziate resteranno intatti.`)) return;
                    const kept = myDramas.filter((d) => (getP(d.id).watched || 0) > 0);
                    setMyDramas(kept);
                    alert("Watchlist svuotata! I tuoi Completati e le serie iniziate sono rimasti intatti.");
                  }}
                >
                  🗑️ Svuota tutta la Watchlist
                </button>
              
              
              <textarea className="sk-area" style={{ minHeight: "52px" }} placeholder="Incolla qui un codice backup..." value={backupText} onChange={(e) => setBackupText(e.target.value)} />
              {backupText && <button className="sk-add-pill" onClick={restoreBackup}>Ripristina ora</button>}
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

            <div
              className="sk-set-row"
              onClick={async () => {
                if (installPrompt) {
                  installPrompt.prompt();
                  await installPrompt.userChoice;
                  setInstallPrompt(null);
                } else {
                  alert("Se l'app non è già installata sul telefono, tocca i 3 puntini in alto a destra nel browser (o Condividi su iPhone) e scegli 'Installa app' o 'Aggiungi a schermata Home'.");
                }
              }}
            >
              <div className="sk-set-ico">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><rect x="5" y="2" width="14" height="20" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>
              </div>
              <div>
                <strong style={{ display: "block", fontSize: "0.92rem" }}>Installa App sul telefono</strong>
                <span style={{ fontSize: "0.75rem", color: "#7a5c68" }}>
                  {installPrompt ? "Tocca qui per installare subito SAKURA K-DRAMA" : "Aggiungi SAKURA K-DRAMA alla schermata Home"}
                </span>
              </div>
            </div>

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
          <div className="sk-modal">
            <button className="sk-back-btn" onClick={() => setSelectedActor(null)} title="Chiudi filmografia">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
            </button>
            <div style={{ paddingTop: "56px", textAlign: "center", marginBottom: "16px" }}>
              {selectedActor.photo && (
                <img src={selectedActor.photo} alt={selectedActor.name} style={{ width: "84px", height: "84px", borderRadius: "50%", objectFit: "cover", border: "3px solid #e63973", margin: "0 auto 8px" }} />
              )}
              <h2 style={{ fontSize: "1.3rem", fontWeight: 900 }}>{selectedActor.name}</h2>
              <p className="sk-muted">Drama e serie in cui ha recitato</p>
            </div>
            <div className="sk-grid3">
              {selectedActor.works.map((w) => (
                <div key={w.id} onClick={() => { setLastActor(selectedActor); setSelectedActor(null); openDrama(w, true); }}>
                  <div className="sk-grid-item">
                    {w.image && <img src={w.image} alt={w.title} />}
                  </div>
                  <div className="sk-grid-title">{w.title}</div>
                </div>
              ))}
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
    <div className="sk-modal">
      <button
        className="sk-back-btn"
        onClick={() => {
          setActivePrivateConversation(null);
          setPrivateChatTarget(null);
          setPrivateMessages([]);
          setPrivateMessageText("");
        }}
        title="Chiudi chat"
      >
        ✕
      </button>

      <div style={{ paddingTop: "56px" }}>
        <h2>Chat con {privateChatTarget.nick}</h2>
        <p className="sk-muted">Conversazione privata</p>

        <div
          style={{
            minHeight: "220px",
            maxHeight: "50vh",
            overflowY: "auto",
            padding: "12px",
            background: "#fff5f8",
            borderRadius: "14px",
            margin: "16px 0"
          }}
        >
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
                  style={{
                    maxWidth: "82%",
                    padding: "10px 13px",
                    borderRadius: "14px",
                    background:
                      message.uid === user?.uid ? "#f8c5d8" : "#ffffff",
                    overflowWrap: "anywhere"
                  }}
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
              <textarea className="sk-area" placeholder={"Goblin\nVincenzo\nDemon Slayer"} value={bulkText} onChange={(e) => setBulkText(e.target.value)} />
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
                <strong>1. Dati raccolti:</strong> SAKURA K-DRAMA raccoglie esclusivamente l'indirizzo email, il nickname e l'immagine profilo scelti volontariamente dall'utente per sincronizzare le liste di visione su Google Firebase.<br /><br />
                <strong>2. Contenuti e Chat:</strong> I commenti pubblicati nelle discussioni sono visibili agli altri utenti. È vietato pubblicare contenuti offensivi o spoiler non segnalati.<br /><br />
                <strong>3. Cancellazione dati:</strong> L'utente può eliminare in qualsiasi momento il proprio account e tutti i dati associati tramite il pulsante "Elimina definitivamente account e dati" nelle Impostazioni.<br /><br />
                <strong>4. Fonte Catalogo:</strong> I dati e le locandine delle serie TV e degli anime sono forniti tramite API ufficiale TMDb (The Movie Database).
              </p>
              <button className="sk-btn-main" onClick={() => setShowPrivacy(false)}>Ho capito</button>
            </div>
          </div>
        </div>
      )}
            {selected && (
        <div className="sk-overlay" style={{ zIndex: 10010 }}>
                  <div className="sk-modal" style={{ minHeight: "100dvh", width: "100%" }}>
                      
            <button
              className="sk-back-btn"
              onClick={() => {
                setSelected(null);
                if (lastActor) {
                  setSelectedActor(lastActor);
                  setLastActor(null);
                }
              }}
              title="Torna indietro"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
            </button>

            <div className="sk-detail-banner">
              <img src={selected.backdrop || selected.image} alt={selected.title} />
              <div className="sk-detail-banner-grad" />
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: "12px", marginTop: "-36px", position: "relative", zIndex: 5, marginBottom: "12px" }}>
              <div style={{ minWidth: 0 }}>
                {selected.score && <div className="sk-star-pill">★ {selected.score}</div>}
                <h2 style={{ fontSize: "1.4rem", fontWeight: 900, lineHeight: 1.15, marginBottom: "4px", color: "#1f171b" }}>{selected.title}</h2>
                <p style={{ fontSize: "0.78rem", color: "#7a5c68", fontWeight: 700 }}>{selected.firstAir ? selected.firstAir.slice(0, 4) + " · " : ""}{selected.country} · {selected.episodes} ep.</p>
              </div>
              {selected.trailerKey && (
                <a href={"https://" + ["www", "youtube", "com"].join(".") + "/watch?v=" + selected.trailerKey} target="_blank" rel="noreferrer" style={{ width: "46px", height: "46px", borderRadius: "50%", background: "linear-gradient(135deg, #ff4d8d, #d61f62)", color: "#ffffff", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, boxShadow: "0 4px 16px rgba(230,57,115,0.4)" }} title="Guarda Trailer">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="#ffffff"><polygon points="6 4 20 12 6 20 6 4"/></svg>
                </a>
              )}
            </div>

            <p style={{ fontSize: "0.84rem", color: "#4a353e", lineHeight: 1.55, marginBottom: "14px" }}>{selected.description}</p>

            {selected.cast && selected.cast.length > 0 && (
              <div style={{ display: "flex", gap: "10px", overflowX: "auto", marginBottom: "14px", paddingBottom: "4px" }}>
                {selected.cast.map((c) => (
                  <div key={c.name} onClick={() => openActor(c)} style={{ textAlign: "center", width: "68px", flexShrink: 0, cursor: "pointer" }}>
                    {c.profile_path ? (
                      <img src={getImg(c.profile_path, "w185")} alt={c.name} style={{ width: "54px", height: "54px", borderRadius: "50%", objectFit: "cover", border: "1.5px solid #e63973", margin: "0 auto 4px" }} />
                    ) : (
                      <div style={{ width: "54px", height: "54px", borderRadius: "50%", background: "#fce8ef", margin: "0 auto 4px" }} />
                    )}
                    <div style={{ fontSize: "0.68rem", fontWeight: 700, lineHeight: 1.2, color: "#1f171b" }}>{c.name}</div>
                  </div>
                ))}
              </div>
            )}

            <div className="sk-card" style={{ padding: "12px", borderRadius: "22px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                <strong style={{ fontSize: "0.84rem", color: "#e63973" }}>Streaming & Colonna Sonora (OST)</strong>
                {selected.watchLink && (
                  <a href={selected.watchLink} target="_blank" rel="noreferrer" style={{ fontSize: "0.74rem", color: "#e63973", fontWeight: 800, textDecoration: "none" }}>
                    Apri link →
                  </a>
                )}
              </div>
              {selected.providers && selected.providers.length > 0 ? (
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "8px" }}>
                  {selected.providers.map((pr) => (
                    <div key={pr.provider_name} style={{ display: "flex", alignItems: "center", gap: "6px", background: "#fdf6f8", border: "1px solid #efd0dc", padding: "5px 10px", borderRadius: "99px" }}>
                      {pr.logo_path && <img src={getImg(pr.logo_path, "w92")} alt={pr.provider_name} style={{ width: "20px", height: "20px", borderRadius: "50%" }} />}
                      <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "#1f171b" }}>{pr.provider_name}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ fontSize: "0.76rem", color: "#7a5c68", marginBottom: "8px" }}>Disponibilità su Netflix/Prime non segnalata in Italia.</p>
              )}
              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                <a
                  href={"https://" + ["www", "viki", "com"].join(".") + "/search?q=" + encodeURIComponent(selected.title)}
                  target="_blank"
                  rel="noreferrer"
                  style={{ display: "inline-flex", alignItems: "center", gap: "5px", background: "#0284c7", color: "#ffffff", padding: "6px 12px", borderRadius: "99px", fontSize: "0.75rem", fontWeight: 800, textDecoration: "none" }}
                >
                  Rakuten Viki
                </a>
                <a
                  href={"https://" + ["www", "youtube", "com"].join(".") + "/results?search_query=" + encodeURIComponent(selected.title + " OST full playlist")}
                  target="_blank"
                  rel="noreferrer"
                  style={{ display: "inline-flex", alignItems: "center", gap: "5px", background: "#e63973", color: "#ffffff", padding: "6px 12px", borderRadius: "99px", fontSize: "0.75rem", fontWeight: 800, textDecoration: "none" }}
                >
                  🎵 Ascolta OST
                </a>
                <a
                  href={"https://" + ["open", "spotify", "com"].join(".") + "/search/" + encodeURIComponent(selected.title + " OST")}
                  target="_blank"
                  rel="noreferrer"
                  style={{ display: "inline-flex", alignItems: "center", gap: "5px", background: "#16a34a", color: "#ffffff", padding: "6px 12px", borderRadius: "99px", fontSize: "0.75rem", fontWeight: 800, textDecoration: "none" }}
                >
                  🎧 Spotify OST
                </a>
              </div>
            </div>
                        <div className="sk-card" style={{ padding: "14px", borderRadius: "24px", marginBottom: "12px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                <strong style={{ fontSize: "0.86rem", color: "#1f171b" }}>Il tuo voto & Reazione</strong>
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

            <div className="sk-card" style={{ padding: "14px", borderRadius: "24px", marginBottom: "12px" }}>
              <div style={{ display: "flex", gap: "6px", marginBottom: (getP(selected.id).folders || []).length > 0 ? "10px" : "0" }}>
                <select
                  value=""
                  onChange={(e) => { if (e.target.value) toggleFolder(selected.id, e.target.value); }}
                  style={{ flex: 1, background: "#fdf6f8", color: "#8c1d40", border: "1px solid #efd0dc", borderRadius: "99px", padding: "7px 12px", fontSize: "0.76rem", fontWeight: 800, outline: "none" }}
                >
                  <option value="">+ Aggiungi a una cartella...</option>
                  {folders.filter((f) => !(getP(selected.id).folders || []).includes(f)).map((f) => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
                <button className={`sk-pill ${getP(selected.id).favorite ? "active" : ""}`} style={{ padding: "6px 11px", fontSize: "0.74rem" }} onClick={() => setP(selected.id, { favorite: !getP(selected.id).favorite })}>
                  {getP(selected.id).favorite ? "♥ Preferito" : "♡"}
                </button>
                <button className={`sk-pill ${getP(selected.id).paused ? "active" : ""}`} style={{ padding: "6px 11px", fontSize: "0.74rem" }} onClick={() => setP(selected.id, { paused: !getP(selected.id).paused })}>
                  {getP(selected.id).paused ? "▶ Riprendi" : "⏸ Pausa"}
                </button>
                <button className="sk-pill" style={{ padding: "6px 10px", fontSize: "0.74rem", color: "#dc2626" }} onClick={() => { setMyDramas((p) => p.filter((x) => x.id !== selected.id)); setSelected(null); setLastActor(null); }} title="Rimuovi dalla lista">
                  🗑
                </button>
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
            </div>

            {!myDramas.some((x) => x.id === selected.id) && (
              <button className="sk-btn-main" style={{ marginBottom: "12px", borderRadius: "16px" }} onClick={() => { addToCatalog(selected); setSelected(null); setLastActor(null); }}>
                + Aggiungi alla Watchlist
              </button>
            )}
                        <div className="sk-card" style={{ padding: "14px", borderRadius: "24px", marginBottom: "12px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "6px", marginBottom: "8px", flexWrap: "wrap" }}>
                <strong style={{ fontSize: "0.84rem", color: "#1f171b" }}>Episodi ({getP(selected.id).watched}/{selected.episodes})</strong>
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

              <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: "6px" }}>
                {Array.from({ length: selected.episodes }, (_, i) => i + 1).map((ep) => {
                  const p = getP(selected.id);
                  const done = p.watchedList && p.watchedList.length > 0 ? p.watchedList.includes(ep) : ep <= p.watched;
                  return (
                    <button key={ep} onClick={() => toggleEpisode(selected, ep)} style={{ padding: "7px 2px", borderRadius: "12px", border: done ? "none" : "1px solid #efd0dc", fontSize: "0.74rem", fontWeight: 800, background: done ? "#e63973" : "#fdf6f8", color: done ? "#ffffff" : "#1f171b", cursor: "pointer" }}>
                      {done ? `✓ ${ep}` : ep}
                    </button>
                  );
                })}
              </div>
            </div>

            <input
              className="sk-area"
              style={{ borderRadius: "16px", padding: "10px 14px", fontSize: "0.82rem", marginBottom: "12px" }}
              placeholder="✏️ Scrivi una nota privata su questo titolo..."
              value={getP(selected.id).note}
              onChange={(e) => setP(selected.id, { note: e.target.value })}
            />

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

            {selected.reviews && selected.reviews.length > 0 && (
              <div style={{ marginTop: "12px", borderTop: "1px solid #efd0dc", paddingTop: "12px" }}>
                <strong style={{ display: "block", fontSize: "0.88rem", color: "#e63973", marginBottom: "8px" }}>Recensioni del pubblico</strong>
                <div style={{ display: "flex", flexDirection: "column", gap: "8px", maxHeight: "150px", overflowY: "auto" }}>
                  {selected.reviews.map((r, idx) => (
                    <div key={idx} className="sk-card" style={{ padding: "9px 11px", marginBottom: 0 }}>
                      <div style={{ fontSize: "0.74rem", fontWeight: 800, color: "#8c1d40", marginBottom: "3px" }}>
                        {r.author} {r.rating ? `· ★ ${r.rating}` : ""}
                      </div>
                      <p style={{ fontSize: "0.78rem", lineHeight: 1.4, color: "#4a353e" }}>{r.content.length > 220 ? r.content.slice(0, 220) + "..." : r.content}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
                        
<div style={{ marginTop: "14px", borderTop: "1px solid #efd0dc", paddingTop: "12px" }}>
  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
    <strong style={{ fontSize: "0.9rem", color: "#e63973" }}>
      Discussione Fan
    </strong>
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
        <input
          className="sk-area"
          style={{ marginBottom: 0, padding: "7px 10px", fontSize: "0.8rem" }}
          value={user.nick}
          readOnly
        />
        <select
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
          placeholder="Scrivi un commento..."
          value={chatText}
          onChange={(e) => setChatText(e.target.value)}
        />
        <button
          onClick={() => setChatSpoiler(!chatSpoiler)}
          className={`sk-pill ${chatSpoiler ? "active" : ""}`}
          style={{ padding: "0 10px" }}
        >
          {chatSpoiler ? "Spoiler ON" : "Spoiler"}
        </button>
        <button className="sk-add-pill" onClick={sendChat}>Invia</button>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "8px", maxHeight: "180px", overflowY: "auto" }}>
        {chatMsgs.length === 0 ? (
          <p className="sk-muted" style={{ fontSize: "0.78rem" }}>
            Nessun commento ancora. Scrivi il primo.
          </p>
        ) : chatMsgs.map((m) => {
          const isHidden = m.spoiler && !revealedIds.includes(m.id);
          const isMine = m.uid === user.uid;
          const msgAv = m.avatar || "";

          return (
            <div
              key={m.id}
              onClick={() => isHidden && setRevealedIds([...revealedIds, m.id])}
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
                          if (!window.confirm("Vuoi eliminare questo commento?")) return;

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
                        reportChatMessage(m);
                      }}
                      style={{ background: "none", border: "none", color: "#b45309", cursor: "pointer", fontSize: "0.7rem" }}
                    >
                      Segnala
                    </button>
                  )}
                </div>
              </div>

              {isHidden ? (
                <div style={{ fontSize: "0.78rem", color: "#e63973", fontWeight: 700 }}>
                  Contiene spoiler ({m.ep}) — Tocca per leggere
                </div>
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
            
                <button onClick={() => setChatSpoiler(!chatSpoiler)} className={`sk-pill ${chatSpoiler ? "active" : ""}`} style={{ padding: "0 10px" }}>
                  {chatSpoiler ? "Spoiler ON" : "Spoiler"}
                </button>
                <button className="sk-add-pill" onClick={sendChat}>Invia</button>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "8px", maxHeight: "180px", overflowY: "auto" }}>
                {chatMsgs.length === 0 ? <p className="sk-muted" style={{ fontSize: "0.78rem" }}>Nessun commento ancora. Scrivi il primo.</p> : chatMsgs.map((m) => {
                  const isHidden = m.spoiler && !revealedIds.includes(m.id);
const isMine = !!user && m.uid === user.uid;
          
                  const msgAv = m.avatar || "";
                  return (
                    <div key={m.id} onClick={() => isHidden && setRevealedIds([...revealedIds, m.id])} className="sk-card" style={{ padding: "9px 11px", marginBottom: 0, cursor: isHidden ? "pointer" : "default" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.72rem", color: "#8c1d40", marginBottom: "4px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                          {msgAv.startsWith("data:") && <img src={msgAv} alt="" style={{ width: "20px", height: "20px", borderRadius: "50%", objectFit: "cover" }} />}
                          <strong>{m.user} · {m.ep}</strong>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          <span style={{ color: "#7a5c68" }}>{m.time}</span>
                                              {isMine ? (
                      <>
                        <button
                          onClick={async (e) => {
                            e.stopPropagation();
                            const ed = window.prompt("Modifica commento:", m.text)?.trim();
                            if (!ed || !user || m.uid !== user.uid) return;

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
                            if (!user || m.uid !== user.uid) return;
                            if (!window.confirm("Vuoi eliminare questo commento?")) return;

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
                    ) : null}
 {user && !isMine && m.uid ? (
  <button
    onClick={(e) => {
      e.stopPropagation();
      reportChatMessage(m);
    }}
    style={{
      background: "none",
      border: "none",
      color: "#b45309",
      cursor: "pointer",
      fontSize: "0.7rem"
    }}
  >
    Segnala
  </button>
) : null}                         
                        </div>
                      </div>
                      {isHidden ? (
                        <div style={{ fontSize: "0.78rem", color: "#e63973", fontWeight: 700 }}>Contiene spoiler ({m.ep}) — Tocca per leggere</div>
                      ) : (
                        <p style={{ fontSize: "0.82rem", lineHeight: 1.4, color: "#1f171b" }}>{m.text}</p>
                      )}
                    </div>
                  );
                                                     })}

            </div>
          </div>
      )}

      <nav className="sk-nav-float">
        <button className={nav === "Discover" ? "active" : ""} onClick={() => setNav("Discover")}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <span>Scopri</span>
        </button>
        <button className={nav === "Watch" ? "active" : ""} onClick={() => setNav("Watch")}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
          <span>Vedere</span>
        </button>
        <button className={nav === "Lists" ? "active" : ""} onClick={() => setNav("Lists")}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
          <span>Liste</span>
        </button>
        <button className={nav === "Calendar" ? "active" : ""} onClick={() => setNav("Calendar")}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
          <span>Calendario</span>
        </button>
        <button type="button" className={nav === "Community" ? "active" : ""} aria-current={nav === "Community" ? "page" : undefined} onClick={() => { setNav("Community"); showCommunityView("feed"); }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>
          <span>Community</span>
        </button>
        <button className={nav === "Profile" ? "active" : ""} onClick={() => setNav("Profile")}>
          {avatar.startsWith("data:") ? (
            <img src={avatar} alt="Profilo" style={{ width: "20px", height: "20px", borderRadius: "50%", objectFit: "cover" }} />
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
          )}
          <span>Profilo</span>
        </button>
      </nav>
    </main>
  );
}
export default App;
