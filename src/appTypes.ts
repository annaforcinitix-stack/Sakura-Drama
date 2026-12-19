import type { ActorDetails } from "./catalogData";
import type { ReviewItem } from "./DramaReview";

export type InstallPrompt = Event & { prompt: () => Promise<unknown>; userChoice: Promise<{ outcome: string }> };

export const providerModes = { flatrate: "Abbonamento", free: "Gratis", ads: "Con pubblicità", rent: "Noleggio", buy: "Acquisto" } as const;
export type Provider = { provider_name: string; logo_path: string; mode?: keyof typeof providerModes };
export type CastMember = {
  original_name?: string;
  id?: number;
  name: string;
  profile_path: string;
  knownFor?: string;
  character?: string;
};

export type Drama = { id: number; movie?: boolean; genreIds?: number[]; keywordNames?: string[]; originalTitle?: string; popularity?: number; title: string; country: string; episodes: number; runtime?: number; broadcastStatus?: string; italyRating?: string; voteCount?: number; image: string; backdrop?: string; firstAir?: string; nextAirDate?: string; nextEpNum?: number; description: string; score?: string; providers?: Provider[]; watchLink?: string; trailerKey?: string; cast?: CastMember[]; reviews?: ReviewItem[]; similar?: Drama[]; };
export type Prog = { watched: number; watchedList?: number[]; watchedSpecials?: number[]; rating: number; mood?: string; note: string; favorite: boolean; watchlist: boolean; paused?: boolean; abandoned?: boolean; privateReview?: string; rewatch?: { episodeCount: number; watched: number }; rewatches?: number; folders?: string[]; };
export type ChatMsg = {
  id: string;
  uid?: string;
  user: string;
  avatar?: string;
  ep: string;
  text: string;
  spoiler: boolean;
  time: string;
};
export type UserAcc = {
  uid: string;
  email: string;
  nick: string;
  avatar?: string;
  token: string;
  refreshToken: string;
  expiresAt: number;
};

export type ActorSheet = { id: number; name: string; originalName?: string; photo: string; details?: ActorDetails; status: "loading" | "ready" | "error" };

export type PrivateMessage = {
  id: string;
  uid: string;
  user: string;
  avatar?: string;
  text: string;
  time: number;
};

export type PrivateInboxItem = {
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

export type StoryItem = { dramaId: number; dramaTitle: string; dramaImage: string; epText: string; caption: string; createdAt: number; };
export type CommunityComment = {
  id: string;
  authorUid: string;
  nick: string;
  avatar: string;
  text: string;
  createdAt: number;
  replyTo?: string;
};

export const communityClubs = [
  ["k-drama", "K-drama"], ["c-drama", "C-drama"], ["bl-gl", "BL e GL"], ["ost", "Colonne sonore"],
] as const;

export type CommunityPost = {
  id: string;
  authorUid: string;
  nick: string;
  avatar: string;
  text: string;
  imageUrl: string;
  spoiler?: boolean;
  kind?: "review";
  weeklyQuestion?: string;
  club?: string;
  poll?: { options: string[] };
  pollVotes?: Record<string, number>;
  spoilerEpisode?: string;
  drama?: { id: number; title: string };
  createdAt: number;
  likes?: Record<string, boolean>;
  comments?: Record<string, CommunityComment>;
};

export const emptyP: Prog = { watched: 0, watchedList: [], rating: 0, mood: "", note: "", favorite: false, watchlist: false, paused: false, folders: [] };

export const MOOD_TAGS = ["😭 Ho pianto", "😱 Colpo di scena", "💔 Second Lead", "🔥 Capolavoro", "🥰 Dolcissimo", "😂 Divertentissimo"];

export function normalizeFanSearch(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("it");
}

export function readCommunityPreference(key: string) {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}
