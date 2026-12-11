import type { CastMember, Drama } from "./App";

export const catalogDefaults = {
  country: "",
  genre: "",
  year: "",
  season: "",
  provider: "",
  status: "",
  sort: "first_air_date.desc",
};
export type CatalogFilters = typeof catalogDefaults;
export type CatalogOption = { value: string; label: string };

export const quickCountries = [
  { value: "KR", label: "Corea", icon: "🇰🇷" },
  { value: "CN", label: "Cina", icon: "🇨🇳" },
  { value: "JP", label: "Giappone", icon: "🇯🇵" },
  { value: "TH", label: "Thailandia", icon: "🇹🇭" },
  { value: "TW", label: "Taiwan", icon: "🇹🇼" },
  { value: "", label: "Tutti", icon: "▦" },
];

export const genres = [
  { value: "romance", label: "Romantico", art: "romance" },
  { value: "historical", label: "Storico", art: "historical" },
  { value: "35", label: "Commedia", art: "comedy" },
  { value: "10765", label: "Fantasy", art: "fantasy" },
  { value: "16", label: "Anime e animazione" },
  { value: "18", label: "Dramma" },
  { value: "10759", label: "Azione e avventura" },
  { value: "9648", label: "Mistero" },
  { value: "80", label: "Crime" },
  { value: "10768", label: "Guerra e politica" },
  { value: "10751", label: "Famiglia" },
];

export const platforms = [
  { value: "8", label: "Netflix" },
  { value: "119", label: "Prime Video" },
  { value: "337", label: "Disney+" },
  { value: "344", label: "Rakuten Viki" },
  { value: "350", label: "Apple TV" },
  { value: "283", label: "Crunchyroll" },
];

export const broadcastStatuses = [
  { value: "0", label: "In corso o di ritorno" },
  { value: "1|2", label: "Annunciata o in produzione" },
  { value: "3", label: "Terminata" },
  { value: "4", label: "Cancellata" },
];

const narrativeGenres = [16, 18, 35, 80, 9648, 10751, 10759, 10762, 10765, 10766, 10768];
const nonNarrativeGenres = [99, 10763, 10764, 10767];

export function isNarrativeSeries(genreIds: number[] = []) {
  return genreIds.some((id) => narrativeGenres.includes(id)) &&
    !genreIds.some((id) => nonNarrativeGenres.includes(id));
}

const TMDB_MAX_PAGE = 500;
const displayNames = new Intl.DisplayNames(["it"], { type: "region" });
const watchRegion = "IT";

export const regionName = (country: string) => displayNames.of(country) || country;

export function localDateString(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export const initialCountries = ["KR", "CN", "JP", "TH", "TW", "HK", "PH", "IN", "ID", "VN", "MY", "SG", "TR", "IT", "GB", "US"]
  .map((value) => ({ value, label: regionName(value) }))
  .sort((a, b) => a.label.localeCompare(b.label, "it"));

export type TmdbTvItem = {
  id: number;
  name?: string;
  original_name?: string;
  origin_country?: string[];
  genre_ids?: number[];
  poster_path?: string | null;
  backdrop_path?: string | null;
  overview?: string;
  first_air_date?: string;
  vote_average?: number;
};

type PersonItem = {
  id: number;
  name: string;
  profile_path: string | null;
  known_for_department: string;
  known_for?: { name?: string; title?: string }[];
};

type Keyword = { id: number; name: string };
type WatchProvider = { provider_id: number };
type TvFilters = {
  status?: string;
  keywords?: { results: Keyword[] };
  "watch/providers"?: {
    results?: Record<string, { flatrate?: WatchProvider[]; free?: WatchProvider[]; ads?: WatchProvider[]; rent?: WatchProvider[]; buy?: WatchProvider[] }>;
  };
};

type TmdbPage<T> = { results: T[]; total_pages: number };

export type CatalogPage<T> = { results: T[]; hasMore: boolean };

export type NewsCategory = "Tutte" | "Uscite" | "Annunci" | "Cast" | "On Air" | "Trailer";
export type NewsTitle = Drama & { movie?: boolean };
export type NewsFilters = { regions: string[]; section: string; period: string; genre: string; provider: string };

const keywordCache = new Map<string, number[]>();
const broadcastStatusNames: Record<string, string> = {
  "0": "Returning Series",
  "1": "Planned",
  "2": "In Production",
  "3": "Ended",
  "4": "Canceled",
};

export function createCatalogApi(base: string, apiKey: string, imageUrl: (path: string, size?: string) => string) {
  async function request<T>(path: string, params: Record<string, string>, signal?: AbortSignal): Promise<T> {
    const url = `${base}${path}?${new URLSearchParams({ api_key: apiKey, language: "it-IT", ...params })}`;
    const res = await fetch(url, { signal });
    if (!res.ok) throw new Error(`TMDB ${res.status}`);
    const data = await res.json();
    if (data.success === false) throw new Error("Risposta TMDB non valida.");
    return data as T;
  }

  function mapDrama(item: TmdbTvItem): Drama {
    return {
      id: item.id,
      genreIds: item.genre_ids,
      title: item.name || item.original_name || "Titolo sconosciuto",
      country: item.origin_country?.map(regionName).join(", ") || "",
      episodes: 16,
      image: imageUrl(item.poster_path || ""),
      backdrop: imageUrl(item.backdrop_path || item.poster_path || "", "w780"),
      description: item.overview || "Trama non disponibile.",
      firstAir: item.first_air_date || "",
      score: item.vote_average ? item.vote_average.toFixed(1) : "",
    };
  }

  async function loadCountries(signal: AbortSignal) {
    const list = await request<{ iso_3166_1: string }[]>("/configuration/countries", {}, signal);
    return [...new Set([...initialCountries.map(({ value }) => value), ...list.map((country) => country.iso_3166_1)])]
      .map((value) => ({ value, label: regionName(value) }))
      .sort((a, b) => a.label.localeCompare(b.label, "it"));
  }

  async function resolveKeywords(genre: string, signal: AbortSignal) {
    if (genre === "romance") return [9840];
    if (genre !== "historical") return [];

    const cached = keywordCache.get(genre);
    if (cached) return cached;
    const { results } = await request<TmdbPage<Keyword>>("/search/keyword", { query: "historical" }, signal);
    const relevant = /^(historical|historical drama|historical fiction|historical romance|historical fantasy|historical period drama|historical setting)$/i;
    const ids = results.filter(({ name }) => relevant.test(name)).map(({ id }) => id);
    if (!ids.length) throw new Error("Parole chiave storiche non disponibili.");
    keywordCache.set(genre, ids);
    return ids;
  }

  function dateRange(filters: CatalogFilters): [string, string] | undefined {
    if (!filters.year && !filters.season) return undefined;
    const year = String(filters.year ? Number(filters.year) : new Date().getFullYear()).padStart(4, "0");
    const quarters: Record<string, [string, string]> = {
      winter: ["01-01", "03-31"],
      spring: ["04-01", "06-30"],
      summer: ["07-01", "09-30"],
      fall: ["10-01", "12-31"],
    };
    const [start, end] = quarters[filters.season] || ["01-01", "12-31"];
    return [`${year}-${start}`, `${year}-${end}`];
  }

  async function queryPage(query: string, filters: CatalogFilters, page: number, signal: AbortSignal): Promise<CatalogPage<Drama>> {
    const keywords = await resolveKeywords(filters.genre, signal);
    const genreId = Number(filters.genre);
    const range = dateRange(filters);
    const pageParams = { page: String(page) };

    if (!query) {
      const params = { ...pageParams, sort_by: filters.sort } as Record<string, string>;
      if (filters.country) params.with_origin_country = filters.country;
      params.with_genres = genreId ? String(genreId) : narrativeGenres.join("|");
      params.without_genres = nonNarrativeGenres.join(",");
      if (keywords.length) params.with_keywords = keywords.join("|");
      if (filters.status) params.with_status = filters.status;
      if (filters.provider) {
        params.with_watch_providers = filters.provider;
        params.watch_region = watchRegion;
      }
      if (range) {
        params["first_air_date.gte"] = range[0];
        params["first_air_date.lte"] = range[1];
      } else if (filters.sort === catalogDefaults.sort && !filters.status) {
        params["first_air_date.lte"] = localDateString(new Date());
      }
      const data = await request<TmdbPage<TmdbTvItem>>("/discover/tv", params, signal);
      return { results: data.results.filter((item) => isNarrativeSeries(item.genre_ids)).map(mapDrama), hasMore: page < Math.min(data.total_pages, TMDB_MAX_PAGE) };
    }

    // TMDB text searches do not accept discover filters. Apply cheap metadata checks
    // first, then request details only for candidates requiring status, keywords or providers.
    const tv = await request<TmdbPage<TmdbTvItem>>("/search/tv", { ...pageParams, query }, signal);
    const candidates = tv.results.filter((item) =>
      (!item.genre_ids?.length || isNarrativeSeries(item.genre_ids)) &&
      (!filters.country || item.origin_country?.includes(filters.country)) &&
      (!genreId || item.genre_ids?.includes(genreId)) &&
      (!range || (item.first_air_date && item.first_air_date >= range[0] && item.first_air_date <= range[1]))
    );
    const extraFields: string[] = [];
    if (keywords.length) extraFields.push("keywords");
    if (filters.provider) extraFields.push("watch/providers");
    const statuses = filters.status.split("|").map((status) => broadcastStatusNames[status]);
    const accepted = extraFields.length || filters.status
      ? await Promise.all(candidates.map(async (item) => {
        const detail = await request<TvFilters>(`/tv/${item.id}`, {
          language: "en-US",
          ...(extraFields.length ? { append_to_response: extraFields.join(",") } : {}),
        }, signal);
        if (filters.status && !statuses.includes(detail.status || "")) return false;
        if (keywords.length && !detail.keywords?.results.some(({ id }) => keywords.includes(id))) return false;
        if (!filters.provider) return true;
        const offers = detail["watch/providers"]?.results?.[watchRegion];
        return Object.values(offers || {}).some((entries) =>
          Array.isArray(entries) && entries.some(({ provider_id }) => String(provider_id) === filters.provider)
        );
      }))
      : candidates.map(() => true);
    return {
      results: candidates.filter((_, index) => accepted[index]).map(mapDrama),
      hasMore: page < Math.min(tv.total_pages, TMDB_MAX_PAGE),
    };
  }

  async function searchActors(query: string, page: number, signal: AbortSignal): Promise<CatalogPage<CastMember>> {
    const people = await request<TmdbPage<PersonItem>>("/search/person", { query, page: String(page) }, signal);
    return {
      results: people.results.filter((person) => person.known_for_department === "Acting").map((person) => ({
        id: person.id,
        name: person.name,
        profile_path: person.profile_path || "",
        knownFor: (person.known_for || []).slice(0, 2).map((work) => work.name || work.title).filter(Boolean).join(" · "),
      })),
      hasMore: page < Math.min(people.total_pages, TMDB_MAX_PAGE),
    };
  }

  async function newsPage(filters: NewsFilters, category: NewsCategory, page: number, signal: AbortSignal): Promise<CatalogPage<NewsTitle>> {
    const today = new Date();
    const start = new Date(today);
    const end = new Date(today);
    if (filters.period === "week") start.setDate(today.getDate() - ((today.getDay() + 6) % 7));
    if (filters.period === "week") { end.setTime(start.getTime()); end.setDate(start.getDate() + 6); }
    if (filters.period === "month") {
      start.setDate(1);
      end.setMonth(today.getMonth() + 1, 0);
    }
    const now = localDateString(today);
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    const futureStart = localDateString(tomorrow);
    if (filters.period === "upcoming") end.setDate(today.getDate() + 30);
    const low = filters.period === "upcoming" ? futureStart : filters.period ? localDateString(start) : "";
    const high = filters.period ? localDateString(end) : "";
    const movie = filters.section === "film";
    if (movie && category === "On Air") return { results: [], hasMore: false };
    const mode = movie ? "movie" : "tv";
    const dateField = movie ? "primary_release_date" : "first_air_date";
    const filmGenres: Record<string, string> = { "10765": "14|878", "10759": "28|12", "10768": "10752" };
    const genreId = Number(filters.genre) ? (movie ? filmGenres[filters.genre] || filters.genre : filters.genre) : "";
    const keywordIds = await resolveKeywords(filters.genre, signal);
    const sectionNames = filters.section === "bl" ? ["boys love", "boy's love"] : ["girls love", "girl's love"];
    let sectionKeywords: number[] = [];
    if (filters.section === "bl" || filters.section === "gl") {
      const query = sectionNames[0];
      const cached = keywordCache.get(query);
      if (cached) sectionKeywords = cached;
      else {
        const pages = await Promise.all(sectionNames.map((name) =>
          request<TmdbPage<Keyword>>("/search/keyword", { query: name }, signal)
        ));
        sectionKeywords = [...new Set(pages.flatMap(({ results }) => results.filter(({ name }) => {
          const normalized = name.toLowerCase().replace(/['’-]/g, " ").replace(/\s+/g, " ");
          return filters.section === "bl" ? /\b(boys love|boy s love|boys' love)\b/.test(normalized)
            : /\b(girls love|girl s love|girls' love)\b/.test(normalized);
        }).map(({ id }) => id)))];
        if (sectionKeywords.length) keywordCache.set(query, sectionKeywords);
      }
      if (!sectionKeywords.length) return { results: [], hasMore: false };
    }

    const upcoming = category === "Annunci" || category === "Cast" || filters.period === "upcoming";
    const onAir = category === "On Air";
    const params: Record<string, string> = { page: String(page), sort_by: upcoming ? `${dateField}.asc` : `${dateField}.desc` };
    const effectiveDate = onAir ? "air_date" : dateField;
    const minDate = upcoming ? (low > futureStart ? low : futureStart) : onAir ? low || now : low;
    const maxDate = category === "Uscite" && !upcoming ? (high && high < now ? high : now) : onAir ? high || now : high;
    if (minDate) params[`${effectiveDate}.gte`] = minDate;
    if (maxDate) params[`${effectiveDate}.lte`] = maxDate;
    if (minDate && maxDate && minDate > maxDate) return { results: [], hasMore: false };
    if (filters.regions.length && !filters.regions.includes("other")) params.with_origin_country = filters.regions.join("|");
    if (genreId) params.with_genres = genreId;
    if (filters.section === "drama") {
      params.with_genres = [genreId, "18"].filter(Boolean).join(",");
      params.without_genres = "16";
    }
    if (filters.section === "anime") params.with_genres = [genreId, "16"].filter(Boolean).join(",");
    if (filters.provider) {
      params.watch_region = watchRegion;
      params.with_watch_providers = filters.provider;
    }
    if (onAir) params.with_status = "0";
    if (keywordIds.length) params.with_keywords = keywordIds.join("|");
    else if (sectionKeywords.length) params.with_keywords = sectionKeywords.join("|");

    const data = await request<TmdbPage<TmdbTvItem & { title?: string; original_title?: string; release_date?: string }>>(`/discover/${mode}`, params, signal);
    const primary = new Set(quickCountries.map(({ value }) => value).filter(Boolean));
    const matchRegions = (countries: string[]) => !filters.regions.includes("other") ||
      countries.some((country) => filters.regions.includes(country) || !primary.has(country));
    const candidates = data.results.filter((item) => movie || matchRegions(item.origin_country || []));
    const mapped = await Promise.all(candidates.map(async (item): Promise<NewsTitle | null> => {
      const drama = mapDrama({ ...item, name: item.title || item.name, original_name: item.original_title || item.original_name, first_air_date: item.release_date || item.first_air_date });
      if (movie) {
        if (!filters.regions.includes("other") && category !== "Trailer") return { ...drama, movie: true };
        const detail = await request<{
          production_countries?: { iso_3166_1: string }[];
          videos?: { results: { site: string; type: string; key: string }[] };
        }>(`/movie/${item.id}`, category === "Trailer" ? { append_to_response: "videos" } : {}, signal);
        const countries = item.origin_country || detail.production_countries?.map((country) => country.iso_3166_1) || [];
        if (!matchRegions(countries)) return null;
        const trailerKey = detail.videos?.results?.find((video) => video.site === "YouTube" && ["Trailer", "Teaser"].includes(video.type))?.key;
        if (category === "Trailer" && !trailerKey) return null;
        return { ...drama, movie: true, country: countries.map(regionName).join(", "), trailerKey };
      }
      const extra = [
        ...(category === "Trailer" ? ["videos"] : []),
        ...(sectionKeywords.length && keywordIds.length ? ["keywords"] : []),
      ];
      if (!extra.length && !onAir && filters.section !== "special") return drama;
      const detail = await request<TvFilters & {
        type?: string;
        next_episode_to_air?: { air_date: string; episode_number: number };
        last_episode_to_air?: { air_date: string; episode_number: number };
        videos?: { results: { site: string; type: string; key: string }[] };
      }>(`/tv/${item.id}`, { language: "en-US", ...(extra.length ? { append_to_response: extra.join(",") } : {}) }, signal);
      if (filters.section === "special" && !["Miniseries", "Special"].includes(detail.type || "")) return null;
      if (sectionKeywords.length && keywordIds.length && !detail.keywords?.results?.some(({ id }) => sectionKeywords.includes(id))) return null;
      if (onAir) {
        const episode = [detail.next_episode_to_air, detail.last_episode_to_air].find((episode) =>
          episode && episode.air_date >= minDate && episode.air_date <= maxDate);
        if (!episode) return null;
        return { ...drama, nextAirDate: episode.air_date, nextEpNum: episode.episode_number };
      }
      if (category === "Trailer") {
        const trailerKey = detail.videos?.results?.find((video) => video.site === "YouTube" && ["Trailer", "Teaser"].includes(video.type))?.key;
        if (!trailerKey) return null;
        return { ...drama, trailerKey };
      }
      return drama;
    }));
    return { results: mapped.filter((item): item is NewsTitle => !!item), hasMore: page < Math.min(data.total_pages, TMDB_MAX_PAGE) };
  }

  async function loadSeasons(id: number, signal: AbortSignal) {
    const data = await request<{ seasons?: { season_number: number; air_date: string | null }[] }>(`/tv/${id}`, {}, signal);
    return data.seasons || [];
  }

  return { queryPage, searchActors, loadCountries, mapDrama, newsPage, loadSeasons };
}
