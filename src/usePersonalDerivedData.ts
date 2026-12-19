import { useEffect } from "react";
import type { Dispatch, MutableRefObject, SetStateAction } from "react";
import type { ActorSheet, CommunityPost, Drama, Prog, UserAcc } from "./appTypes";
import { localDateString } from "./catalogData";
import type { createCatalogApi } from "./catalogData";
import { usePersonalDrama } from "./personalDrama";
import { useSeasonReminders } from "./SeasonReminders";
import type { ListStyle } from "./SakuraLists";

type PersonalDerivedDataOptions = {
  user: UserAcc | null;
  nav: string;
  catalogApi: ReturnType<typeof createCatalogApi>;
  myDramas: Drama[];
  getP: (id: number) => Prog;
  watchedEpisodes: (progress: Prog) => number[];
  watchedFilms: Record<number, string>;
  selectedActor: ActorSheet | null;
  actorWorkFilter: string;
  activeFolder: string;
  listSearch: string;
  inFolder: (drama: Drama, name: string) => boolean | undefined;
  openDrama: (drama: Drama) => Promise<void>;
  selectedCalDay: number;
  calendarFollowedOnly: boolean;
  onAirShows: Drama[];
  upcoming: Drama[];
  profileReady: boolean;
  folders: string[];
  listStyle: ListStyle;
  communityPosts: CommunityPost[];
  communityFeedStatus: string;
  preferences: { hidden: string[] };
  replyReadIds: string[];
  loadCommunityPosts: (background?: boolean) => Promise<void>;
  preferenceUid: string;
  setReadReplies: Dispatch<SetStateAction<{ uid: string; ids: string[] } | undefined>>;
  replyReadKey: string;
  sharedPost: MutableRefObject<string | null>;
  setSavedFeed: Dispatch<SetStateAction<boolean>>;
  setClubFilter: Dispatch<SetStateAction<string>>;
  setCommunityView: Dispatch<SetStateAction<any>>;
  setOpenCommunityComments: Dispatch<SetStateAction<string | null>>;
  navigate: (page: any) => void;
};

export function usePersonalDerivedData({
  user, nav, catalogApi, myDramas, getP, watchedEpisodes, watchedFilms,
  selectedActor, actorWorkFilter, activeFolder, listSearch, inFolder, openDrama,
  selectedCalDay, calendarFollowedOnly, onAirShows, upcoming, profileReady,
  folders, listStyle, communityPosts, communityFeedStatus, preferences,
  replyReadIds, loadCommunityPosts, preferenceUid, setReadReplies, replyReadKey,
  sharedPost, setSavedFeed, setClubFilter, setCommunityView,
  setOpenCommunityComments, navigate,
}: PersonalDerivedDataOptions) {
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
  const actorWorks = [...(selectedActor?.details?.works || []), ...(selectedActor?.details?.otherWorks || [])];
  const actorUpcoming = actorWorks.filter((work) => work.firstAir && work.firstAir > localDateString(new Date()))
    .sort((a, b) => (a.firstAir || "").localeCompare(b.firstAir || ""))[0];
  const filteredActorWorks = actorWorks.filter((work) => {
    if (actorWorkFilter === "drama" || actorWorkFilter === "film" || actorWorkFilter === "variety") return work.format === actorWorkFilter;
    if (actorWorkFilter === "watched" && work.format === "film")
      return Object.hasOwn(watchedFilms, work.id) || getP(-work.id).watched >= 1;
    if (actorWorkFilter === "saved" && work.format === "film") return myDramas.some(({ id }) => id === -work.id);
    if ((actorWorkFilter === "watched" || actorWorkFilter === "saved") && work.format !== "drama" && work.format !== "film") return false;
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
  const calendarDays = calDays.map((day) => {
    const followedShows = personal.episodes.flatMap((episode) => {
      if (episode.air_date !== day.iso) return [];
      const drama = myDramas.find(({ id }) => id === episode.id);
      return drama ? [{ ...drama, nextAirDate: episode.air_date, nextEpNum: episode.episode_number }] : [];
    });
    const actorShows = personal.actorReleases.filter(({ drama }) => drama.firstAir === day.iso)
      .map(({ drama }) => drama);
    const shows = [...new Map<number, Drama>([
      ...(!calendarFollowedOnly ? onAirShows.filter(({ nextAirDate }) => nextAirDate === day.iso) : []),
      ...(!calendarFollowedOnly ? upcoming.filter(({ firstAir }) => firstAir === day.iso) : []),
      ...actorShows, ...followedShows,
    ].map((drama) => [drama.id, drama])).values()];
    return { ...day, shows };
  });
  const dayShows = calendarDays[activeCalObj.idx].shows;

  const subscriptions = profileReady && user ? myDramas.filter((drama) => !drama.movie).flatMap((drama) => {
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

  return {
    personal, continueWatching, toStart, totEp, viewingHistory, doneCount,
    completedRewatches, filmCount, actorUpcoming, filteredActorWorks,
    folderDramas, pickRandomDrama, calDays: calendarDays, activeCalObj, dayShows, subscriptions, actorWorks,
    reminderInbox, communityReplies, unreadReplies, openCommunityReply, openReminders,
  };
}
