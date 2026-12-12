import type { Dispatch, SetStateAction } from "react";
import type { Drama, Prog } from "./appTypes";
import { isAsianDrama } from "./catalogData";
import type { TmdbTvItem } from "./catalogData";
import type { CollectionData } from "./CollectionBackup";
import type { ListStyle } from "./SakuraLists";

type CollectionToolsOptions = {
  apiKey: string;
  tmdbUrl: string;
  mapTmdb: (items: TmdbTvItem[]) => Drama[];
  enrichDrama: (drama: Drama) => Promise<Drama>;
  bulkText: string;
  setBulkText: Dispatch<SetStateAction<string>>;
  setLoading: Dispatch<SetStateAction<boolean>>;
  setShowImport: Dispatch<SetStateAction<boolean>>;
  myDramas: Drama[];
  setMyDramas: Dispatch<SetStateAction<Drama[]>>;
  setActiveFolder: Dispatch<SetStateAction<string>>;
  navigate: (page: "Lists") => void;
  profileReady: boolean;
  setTracker: Dispatch<SetStateAction<Record<number, Prog>>>;
  setFolders: Dispatch<SetStateAction<string[]>>;
  setSecretFolders: Dispatch<SetStateAction<string[]>>;
  setListStyle: Dispatch<SetStateAction<ListStyle>>;
  setWatchedFilms: Dispatch<SetStateAction<Record<number, string>>>;
};

export function useCollectionTools({
  apiKey, tmdbUrl, mapTmdb, enrichDrama, bulkText, setBulkText, setLoading,
  setShowImport, myDramas, setMyDramas, setActiveFolder, navigate, profileReady,
  setTracker, setFolders, setSecretFolders, setListStyle, setWatchedFilms,
}: CollectionToolsOptions) {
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
          const detRes = await fetch(tmdbUrl + "/tv/" + tmdbId + "?api_key=" + apiKey + "&language=en-US");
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
        const url = tmdbUrl + "/search/tv?api_key=" + apiKey + "&language=en-US&query=" + encodeURIComponent(cleanTitle);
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
  return { handleBulkImport, restoreCollection, shareApp, shareFolderList };
}
