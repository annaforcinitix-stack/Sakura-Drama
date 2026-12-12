import type { Dispatch, MutableRefObject, SetStateAction } from "react";
import type { Drama, Prog, StoryItem, UserAcc } from "./appTypes";
import type { ListStyle } from "./SakuraLists";
import type { useAuthForm } from "./useAuthForm";
import type { useCommunityState } from "./useCommunityState";

type AccountActionsOptions = {
  user: UserAcc | null;
  setUser: Dispatch<SetStateAction<UserAcc | null>>;
  dbFetch: (path: string, options?: RequestInit) => Promise<Response>;
  apiKey: string;
  authApiUrl: string;
  databaseUrl: string;
  auth: ReturnType<typeof useAuthForm>;
  community: ReturnType<typeof useCommunityState>;
  avatar: string;
  setAvatar: Dispatch<SetStateAction<string>>;
  setCover: Dispatch<SetStateAction<string>>;
  setCoverPos: Dispatch<SetStateAction<string>>;
  setMyStory: Dispatch<SetStateAction<StoryItem | null>>;
  setFollowingUids: Dispatch<SetStateAction<string[]>>;
  setSecretFolders: Dispatch<SetStateAction<string[]>>;
  setIsPrivateProfile: Dispatch<SetStateAction<boolean>>;
  setListStyle: Dispatch<SetStateAction<ListStyle>>;
  setFolders: Dispatch<SetStateAction<string[]>>;
  setMyDramas: Dispatch<SetStateAction<Drama[]>>;
  setWatchedFilms: Dispatch<SetStateAction<Record<number, string>>>;
  setTracker: Dispatch<SetStateAction<Record<number, Prog>>>;
  confirmAction: (message: string) => Promise<boolean>;
  isDeletingAccount: MutableRefObject<boolean>;
  profileSyncInFlight: MutableRefObject<Promise<void> | null>;
};

export function useAccountActions({
  user, setUser, dbFetch, apiKey, authApiUrl, databaseUrl, auth, community,
  avatar, setAvatar, setCover, setCoverPos, setMyStory,
  setFollowingUids, setSecretFolders, setIsPrivateProfile,
  setListStyle, setFolders, setMyDramas, setWatchedFilms, setTracker,
  confirmAction, isDeletingAccount, profileSyncInFlight,
}: AccountActionsOptions) {
  const { authMode, authEmail, setAuthEmail, authPass, setAuthPass, authNick, setAuthMsg } = auth;
  const {
    setStoryCustomImg, setViewingStory, chatUser, setChatUser, setChatMsgs,
    setClubFilter, setComposerOpen, setClubDraft,
    setPollDraft, setReviewDraft,
    setPostDramaId, setViewingProfile, setMyFollowers, setCommunityUsers,
  } = community;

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
      const res = await fetch(authApiUrl + "/accounts:sendOobCode?key=" + apiKey, {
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
      const res = await fetch(authApiUrl + endpoint + apiKey, {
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
    databaseUrl +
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
      databaseUrl +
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
      authApiUrl + "/accounts:delete?key=" + apiKey,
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
  
  
  
  
 



  return {
    handleAvatarUpload, handleStoryPhotoUpload, handleCoverUpload,
    handleResetPassword, handleAuth, logoutUser, deleteAccount,
  };
}
