import { useEffect, useState } from "react";
import type { Drama } from "./appTypes";
import {
  asianRegions, excludedSeriesGenres, excludedSeriesKeywords,
  isAsianDrama, localDateString,
} from "./catalogData";
import type { TmdbTvItem } from "./catalogData";

type HomeCalendarDataOptions = {
  userUid?: string;
  nav: string;
  apiKey: string;
  tmdbUrl: string;
  mapTmdb: (items: TmdbTvItem[]) => Drama[];
};

export function useHomeCalendarData({ userUid, nav, apiKey, tmdbUrl, mapTmdb }: HomeCalendarDataOptions) {
  const [trending, setTrending] = useState<Drama[]>([]);
  const [trailers, setTrailers] = useState<Drama[]>([]);
  const [latest, setLatest] = useState<Drama[]>([]);
  const [upcoming, setUpcoming] = useState<Drama[]>([]);
  const [onAirShows, setOnAirShows] = useState<Drama[]>([]);
  const [scheduleStatus, setScheduleStatus] = useState<"loading" | "ready" | "error">("loading");
  const [selectedCalDay, setSelectedCalDay] = useState<number>(0);
  const [calendarFollowedOnly, setCalendarFollowedOnly] = useState(false);
  const [homeLoading, setHomeLoading] = useState(false);
  const loadOnAirSchedule = async (signal: AbortSignal) => {
    setScheduleStatus("loading");
    try {
      const params = new URLSearchParams({
        api_key: apiKey, language: "en-US", with_origin_country: asianRegions.join("|"),
        without_genres: excludedSeriesGenres.join(","), without_keywords: excludedSeriesKeywords, with_status: "0", sort_by: "popularity.desc",
      });
      const response = await fetch(`${tmdbUrl}/discover/tv?${params}`, { signal });
      if (!response.ok) throw new Error("Calendario non disponibile");
      const { results = [] }: { results?: TmdbTvItem[] } = await response.json();
      const titles = mapTmdb(results.filter((item) => item.poster_path && isAsianDrama(item)).slice(0, 14));
      const detailed: Drama[] = [];
      for (let start = 0; start < titles.length && !signal.aborted; start += 4) {
        const batch = await Promise.all(titles.slice(start, start + 4).map(async (item) => {
          try {
            const response = await fetch(tmdbUrl + "/tv/" + item.id + "?api_key=" + apiKey + "&language=it-IT", { signal });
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
        const res = await fetch(tmdbUrl + "/tv/" + d.id + "/videos?api_key=" + apiKey, { signal });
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
    if (!userUid || !scheduleVisible) return;
    const controller = new AbortController();
    void loadOnAirSchedule(controller.signal);
    return () => controller.abort();
  }, [scheduleVisible, userUid]);

  useEffect(() => {
    if (!userUid || nav !== "News" || trending.length === 0) return;
    const controller = new AbortController();
    void loadTrailersRow(trending, controller.signal);
    return () => controller.abort();
  }, [nav, trending, userUid]);

  // Editorial shelves load independently of catalog filters and pagination.
  useEffect(() => {
    if (!userUid) return;
    const controller = new AbortController();
    const today = localDateString(new Date());
    const editorial = async (filters: Record<string, string>, dramaOnly = false) => {
      const params = new URLSearchParams({
        api_key: apiKey, language: "en-US", with_origin_country: asianRegions.join("|"),
        without_genres: excludedSeriesGenres.join(","), without_keywords: excludedSeriesKeywords,
        ...(dramaOnly ? { with_genres: "18" } : {}), ...filters,
      });
      const response = await fetch(`${tmdbUrl}/discover/tv?${params}`, { signal: controller.signal });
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
  }, [userUid]);

  return {
    trending, trailers, latest, upcoming, onAirShows, scheduleStatus,
    selectedCalDay, setSelectedCalDay,
    calendarFollowedOnly, setCalendarFollowedOnly,
    homeLoading,
  };
}
