import type { Dispatch, SetStateAction } from "react";
import type { UserAcc } from "./appTypes";

type FirebaseClientOptions = {
  user: UserAcc | null;
  setUser: Dispatch<SetStateAction<UserAcc | null>>;
  apiKey: string;
  databaseUrl: string;
};

export function createDbFetch({ user, setUser, apiKey, databaseUrl }: FirebaseClientOptions) {
return async (path: string, options: RequestInit = {}) => {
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
    "https://securetoken.googleapis.com/v1/token?key=" + apiKey,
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
const url = databaseUrl + path + separator + "auth=" + encodeURIComponent(token);

return fetch(url, options);
};
}
