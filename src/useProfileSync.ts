import { completedIds } from "./recommendationRules";
import { isOwner } from "./Tagging";
import { useEffect, useRef, useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import type { Drama, Prog, StoryItem, UserAcc } from "./appTypes";
import type { ListStyle } from "./SakuraLists";

type ProfileSyncOptions = {
  user: UserAcc | null;
  dbFetch: (path: string, options?: RequestInit) => Promise<Response>;
  avatar: string;
  setAvatar: Dispatch<SetStateAction<string>>;
  cover: string;
  setCover: Dispatch<SetStateAction<string>>;
  myStory: StoryItem | null;
  setMyStory: Dispatch<SetStateAction<StoryItem | null>>;
  followingUids: string[];
  setFollowingUids: Dispatch<SetStateAction<string[]>>;
  secretFolders: string[];
  setSecretFolders: Dispatch<SetStateAction<string[]>>;
  isPrivateProfile: boolean;
  setIsPrivateProfile: Dispatch<SetStateAction<boolean>>;
  listStyle: ListStyle;
  setListStyle: Dispatch<SetStateAction<ListStyle>>;
  folders: string[];
  setFolders: Dispatch<SetStateAction<string[]>>;
  myDramas: Drama[];
  setMyDramas: Dispatch<SetStateAction<Drama[]>>;
  watchedFilms: Record<number, string>;
  setWatchedFilms: Dispatch<SetStateAction<Record<number, string>>>;
  tracker: Record<number, Prog>;
  setTracker: Dispatch<SetStateAction<Record<number, Prog>>>;
};

export function visibleDramas(dramas: Drama[], tracker: Record<number, Prog>, secret: string[], isPrivate: boolean) {
  if (isPrivate) return [];
  return dramas.filter(({ id }) => {
    const folders = tracker[id]?.folders || [];
    return !folders.length || folders.some(folder => !secret.includes(folder));
  });
}

export function useProfileSync({
  user, dbFetch,
  avatar, setAvatar, cover, setCover, myStory, setMyStory,
  followingUids, setFollowingUids, secretFolders, setSecretFolders,
  isPrivateProfile, setIsPrivateProfile,
  listStyle, setListStyle, folders, setFolders,
  myDramas, setMyDramas, watchedFilms, setWatchedFilms,
  tracker, setTracker,
}: ProfileSyncOptions) {
  const isDeletingAccount = useRef(false);
  const joinedAtRef = useRef<number | undefined>(undefined);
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
      joinedAtRef.current = cloud?.joinedAt || (cloud ? undefined : Date.now());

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
      const publicDramas = visibleDramas(myDramas, tracker, secretFolders, isPrivateProfile);

      const activeStory =
        !isPrivateProfile &&
        myStory &&
        Date.now() - myStory.createdAt < 86400000
          ? myStory
          : null;

      const publicFolders = isPrivateProfile ? [] : folders
        .filter((folder) => !secretFolders.includes(folder))
        .map((folder) => ({
          name: folder,
          dramaIds: myDramas.filter((d) => (tracker[d.id]?.folders || []).includes(folder)).map((d) => d.id),
        }))
        .filter((folder) => folder.dramaIds.length > 0);

      const publicProfile = {
        joinedAt: joinedAtRef.current || null,
        uid: user.uid,
        nick: user.nick,
        avatar,
        cover,
        isPrivate: isPrivateProfile,
        myStory: activeStory,
        myDramas: publicDramas,
        ...(isOwner(user.nick) ? { sakuraPickIds: completedIds(publicDramas, tracker) } : {}),
        publicFolders
      };

      const privateProfile = {
        joinedAt: joinedAtRef.current || null,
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
  
  
  

  

  return {
    isDeletingAccount,
    profileSyncInFlight,
    profileReady,
    lastProfileSync,
    profileSyncState,
    profileSyncRetry, setProfileSyncRetry,
    online,
  };
}
