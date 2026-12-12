import { useEffect, useState } from "react";
import type { Drama } from "./appTypes";
import { localDateString } from "./catalogData";
import type { ActorDetails, createCatalogApi } from "./catalogData";

type ReminderKind = "episodes" | "actorReleases" | "actorBirthdays" | "seasons" | "community";
type Preferences = { reminders?: Partial<Record<ReminderKind, boolean>>; episodes: number[]; actors: { id: number; name: string }[]; read: string[] };
const empty: Preferences = { episodes: [], actors: [], read: [] };
type Episode = { season_number: number; episode_number: number; air_date: string };
type Schedule = { next?: Episode; last?: Episode; episodes?: number };
type ActorRelease = { drama: ActorDetails["works"][number]; actor: string };

export function usePersonalDrama(uid: string, watchedIds: string, api: ReturnType<typeof createCatalogApi>) {
  const key = `sakura:personal-drama:${uid}`;
  const [stored, setStored] = useState<{ key: string; value: Preferences }>();
  const [schedule, setSchedule] = useState<Record<number, Schedule>>({});
  const [actorData, setActorData] = useState<Record<number, ActorDetails>>();
  const prefs = stored?.key === key ? stored.value : empty;
  const ids = prefs.episodes.join(",");
  const actors = prefs.actors.map(({ id }) => id).join(",");
  const today = localDateString(new Date());

  useEffect(() => {
    let value = empty;
    try {
      const parsed = JSON.parse(localStorage.getItem(key) || "null");
      if (Array.isArray(parsed?.episodes) && Array.isArray(parsed?.actors) && Array.isArray(parsed?.read)) value = parsed;
    } catch {}
    setStored({ key, value });
  }, [key]);

  useEffect(() => {
    if (!uid) return;
    const controller = new AbortController();
    const series = [...new Set([watchedIds, ids].filter(Boolean).join(",").split(",").filter(Boolean).map(Number))];
    async function load() {
      for (let index = 0; index < series.length && !controller.signal.aborted; index += 4) {
        const batch = await Promise.allSettled(series.slice(index, index + 4).map(async (id) =>
          [id, await api.episodeSchedule(id, controller.signal)] as const));
        if (!controller.signal.aborted) setSchedule((current) => ({ ...current, ...Object.fromEntries(batch.flatMap((item) =>
          item.status === "fulfilled" ? [item.value] : [])) }));
      }
    }
    void load();
    window.addEventListener("focus", load);
    return () => { controller.abort(); window.removeEventListener("focus", load); };
  }, [uid, watchedIds, ids, api]);

  useEffect(() => {
    if (!uid || !actors) return;
    const controller = new AbortController();
    const followedIds = actors.split(",").map(Number);
    async function load() {
      for (let index = 0; index < followedIds.length && !controller.signal.aborted; index += 4) {
        const batch = await Promise.allSettled(followedIds.slice(index, index + 4).map(async (id) =>
          [id, await api.actorDetails(id, controller.signal)] as const));
        if (!controller.signal.aborted) setActorData((current) => ({ ...current, ...Object.fromEntries(batch.flatMap((item) =>
          item.status === "fulfilled" ? [item.value] : [])) }));
      }
    }
    void load();
    return () => controller.abort();
  }, [uid, actors, api]);

  const actorWorks = [...new Map<number, ActorRelease>(prefs.actors.flatMap(({ id, name }) =>
    (actorData?.[id]?.works || []).map((drama) => [drama.id, { drama, actor: name }] as const))).values()];
  const actorReleases = actorWorks.filter(({ drama }) => drama.firstAir && drama.firstAir >= today)
    .sort((a, b) => (a.drama.firstAir || "").localeCompare(b.drama.firstAir || ""));
  const episodes = prefs.episodes.flatMap((id) => {
    const details = schedule[id];
    const episode = details?.last?.air_date === today ? details.last : details?.next;
    return episode?.air_date && episode.air_date >= today
      ? [{ ...episode, id, key: `${id}:${episode.season_number}:${episode.episode_number}:${episode.air_date}` }] : [];
  }).sort((a, b) => a.air_date.localeCompare(b.air_date));
  const reminders = { episodes: true, actorReleases: true, actorBirthdays: true, seasons: true, community: true, ...prefs.reminders };
  const weekEnd = new Date();
  weekEnd.setDate(weekEnd.getDate() + 6);
  const recentActorReleases = actorReleases.filter(({ drama }) => drama.firstAir! <= localDateString(weekEnd));
  const actorBirthdays = prefs.actors.flatMap(({ id, name }) => {
    const birthday = actorData?.[id]?.birthday;
    if (!birthday || !/^\d{4}-\d{2}-\d{2}$/.test(birthday)) return [];
    for (let day = 0; day <= 6; day++) {
      const date = new Date();
      date.setDate(date.getDate() + day);
      const iso = localDateString(date);
      if (iso.slice(5) === birthday.slice(5) && birthday < iso) {
        return [{ id, name, date: iso, key: `birthday:${id}:${iso}` }];
      }
    }
    return [];
  }).sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name, "it"));
  const actorKeys = recentActorReleases.map(({ drama }) => `actor:${drama.id}:${drama.firstAir}`);
  const unread = [
    ...(reminders.episodes ? episodes.map(({ key }) => key) : []),
    ...(reminders.actorReleases ? actorKeys : []),
    ...(reminders.actorBirthdays ? actorBirthdays.map(({ key }) => key) : []),
  ].filter((key) => !prefs.read.includes(key));

  function save(value: Preferences) {
    setStored({ key, value });
    try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
  }

  return {
    episodes, unread: unread.length, actorReleases, recentActorReleases, actorBirthdays, actorWorks, followedActors: prefs.actors, reminders,
    toggleReminders: (kind: ReminderKind) => save({ ...prefs, reminders: { ...reminders, [kind]: !reminders[kind] } }),
    followsEpisode: (id: number) => prefs.episodes.includes(id),
    toggleEpisode: (id: number) => save({ ...prefs, episodes: prefs.episodes.includes(id)
      ? prefs.episodes.filter((item) => item !== id) : [...prefs.episodes, id] }),
    toggleActor: (id: number, name: string) => save({ ...prefs, actors: prefs.actors.some((item) => item.id === id)
      ? prefs.actors.filter((item) => item.id !== id) : [...prefs.actors, { id, name }] }),
    markRead: () => { if (unread.length) save({ ...prefs, read: [...prefs.read, ...unread].slice(-250) }); },
    upcoming: (drama: Drama) => schedule[drama.id]?.next,
    episodeCount: (drama: Drama) => Math.max(drama.episodes, schedule[drama.id]?.episodes || 0),
  };
}
