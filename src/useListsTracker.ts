import { useEffect, useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import { emptyP } from "./appTypes";
import type { Drama, Prog } from "./appTypes";
import { localDateString } from "./catalogData";
import { builtInLists } from "./SakuraLists";
import type { ListStyle } from "./SakuraLists";

type ListsTrackerOptions = {
  userUid?: string;
  secretFolders: string[];
  setSecretFolders: Dispatch<SetStateAction<string[]>>;
  confirmAction: (message: string) => Promise<boolean>;
};

export function useListsTracker({ userUid, secretFolders, setSecretFolders, confirmAction }: ListsTrackerOptions) {
  const [listStyle, setListStyle] = useState<ListStyle>({});
  const [folders, setFolders] = useState<string[]>(() => JSON.parse(localStorage.getItem("sakura_v3_folders") || '["Top Drama","BL"]'));
  
     const [activeFolder, setActiveFolder] = useState("");
  
  
  const [listSearch, setListSearch] = useState("");
  const [newFolder, setNewFolder] = useState("");
  const [editLists, setEditLists] = useState(false);
  const [myDramas, setMyDramas] = useState<Drama[]>(() => JSON.parse(localStorage.getItem("sakura_v3_dramas") || "[]"));
  const [watchedFilms, setWatchedFilms] = useState<Record<number, string>>({});
  const [tracker, setTracker] = useState<Record<number, Prog>>(() => JSON.parse(localStorage.getItem("sakura_v3_prog") || "{}"));


  useEffect(() => { localStorage.setItem("sakura_v3_folders", JSON.stringify(folders)); }, [folders]);
  useEffect(() => { localStorage.setItem("sakura_v3_dramas", JSON.stringify(myDramas)); }, [myDramas]);
  useEffect(() => { localStorage.setItem("sakura_v3_prog", JSON.stringify(tracker)); }, [tracker]);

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
  useEffect(() => { setSelectedListTitles([]); }, [activeFolder, userUid]);

  async function emptyPersonalLists(name?: string, ids?: number[]) {
    const uid = userUid;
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
    if (!listRemoval || listRemoval.uid !== userUid) return;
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

  return {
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
  };
}
