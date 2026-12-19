import type { CastMember, Drama } from "./appTypes";
import { providerDisplayNames, weightedRating } from "./recommendationRules";

export const catalogDefaults = {
  section: "drama",
  country: "",
  genre: "",
  year: "",
  yearEnd: "",
  minScore: "",
  minEpisodes: "",
  maxEpisodes: "",
  minRuntime: "",
  maxRuntime: "",
  season: "",
  provider: "",
  availability: "",
  status: "",
  sort: "recent-popular",
};
export type TitleLanguage = "international" | "italian" | "original";

export function normalizeCatalogSearch(value: string) {
  return value.normalize("NFKD").replace(/\p{M}/gu, "").replace(/[’'–—-]+/g, " ").trim().replace(/\s+/g, " ").toLocaleLowerCase("it");
}

export type CatalogFilters = typeof catalogDefaults;
export type CatalogOption = { value: string; label: string };

export const quickCountries = [
  { value: "KR", label: "Corea del Sud" },
  { value: "CN", label: "Cina" },
  { value: "JP", label: "Giappone" },
  { value: "TH", label: "Thailandia" },
  { value: "TW", label: "Taiwan" },
  { value: "", label: "Tutti" },
];

export const genres = [
  { value: "romance", label: "Romantico", art: "romance" },
  { value: "historical", label: "Storico", art: "historical" },
  { value: "35", label: "Commedia", art: "comedy" },
  { value: "10765", label: "Fantasy", art: "fantasy" },
  { value: "18", label: "Dramma" },
  { value: "10759", label: "Azione e avventura" },
  { value: "9648", label: "Mistero" },
  { value: "80", label: "Crime" },
  { value: "10768", label: "Guerra e politica" },
  { value: "10751", label: "Famiglia" },
];

const dramaThemeLabels: Record<string, string> = {
  romance: "Romantico",
  "historical drama": "Storico",
  "historical fiction": "Storico",
  "time travel": "Viaggio nel tempo",
  "time loop": "Anello temporale",
  revenge: "Vendetta",
  "enemies to lovers": "Da nemici a innamorati",
  "second lead": "Second lead",
  "arranged marriage": "Matrimonio combinato",
  "found family": "Famiglia scelta",
};

export function dramaTags(genreIds: readonly number[] = [], keywords: readonly string[] = []) {
  const genreLabels = genres.filter(({ value }) => genreIds.includes(Number(value))).map(({ label }) => label);
  const themeLabels = keywords.flatMap((keyword) => {
    const label = dramaThemeLabels[normalizeCatalogSearch(keyword)];
    return typeof label === "string" ? [label] : [];
  });
  return [...new Set([...genreLabels, ...themeLabels])];
}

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

const narrativeGenres = [18, 35, 80, 9648, 10751, 10759, 10765, 10766, 10768];
export const excludedSeriesGenres = [16, 99, 10762, 10763, 10764, 10767];
const excludedFilmGenres = [16, 99];
// TMDb marks some professional wrestling broadcasts as drama or scripted TV.
export const excludedSeriesKeywords = "206441|191498";

export function isNarrativeSeries(genreIds: number[] = []) {
  return genreIds.some((id) => narrativeGenres.includes(id)) &&
    !genreIds.some((id) => excludedSeriesGenres.includes(id));
}

const TMDB_MAX_PAGE = 500;
const displayNames = new Intl.DisplayNames(["it"], { type: "region" });
const watchRegion = "IT";

export const regionName = (country: string) => displayNames.of(country) || country;

export function localDateString(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

const primaryAsianRegions = ["KR", "CN", "JP", "TH", "TW"];
const otherAsianRegions = ["HK", "MO", "PH", "IN", "ID", "VN", "MY", "SG", "KH", "LA", "MM", "PK", "BD", "NP", "LK", "MN", "BT", "BN", "TL"];
export const asianRegions = [...primaryAsianRegions];
export const initialCountries = asianRegions.map((value) => ({ value, label: regionName(value) }))
  .sort((a, b) => a.label.localeCompare(b.label, "it"));

const asianCountryNames = new Set(asianRegions.flatMap((code) => [code, regionName(code)]));
asianCountryNames.add("Corea"); // Earlier saved records use this label for South Korea.

export function isReleasedAsianDrama(drama: Drama, today: string) {
  return !!drama.firstAir && drama.firstAir <= today &&
    isNarrativeSeries(drama.genreIds) && drama.country.split(",").some((country) => asianCountryNames.has(country.trim()));
}

export const catalogSections = [
  { value: "drama", label: "Drama" }, { value: "bl", label: "BL" }, { value: "gl", label: "GL" },
  { value: "film", label: "Film" }, { value: "anime", label: "Anime" }, { value: "special", label: "Speciali e miniserie" },
];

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
  vote_count?: number;
  popularity?: number;
};

export function isAsianDrama(item: Pick<TmdbTvItem, "origin_country" | "genre_ids">) {
  return !!item.origin_country?.some((country) => asianRegions.includes(country)) && isNarrativeSeries(item.genre_ids);
}

type PersonItem = {
  id: number;
  name: string;
  original_name?: string;
  profile_path: string | null;
  known_for_department: string;
  known_for?: (TmdbTvItem & { media_type?: string })[];
};

type Keyword = { id: number; name: string };
type WatchProvider = { provider_id: number; provider_name?: string };
type TvFilters = {
  status?: string;
  keywords?: { results: Keyword[]; keywords?: Keyword[] };
  "watch/providers"?: {
    results?: Record<string, { flatrate?: WatchProvider[]; free?: WatchProvider[]; ads?: WatchProvider[]; rent?: WatchProvider[]; buy?: WatchProvider[] }>;
  };
};

type TmdbPage<T> = { results: T[]; total_pages: number };

export type CatalogPage<T> = { results: T[]; hasMore: boolean };

export type NewsCategory = "Tutte" | "Uscite" | "Annunci" | "Cast" | "On Air" | "Trailer";
export function actorRoleLabel(character?: string) {
  const role = character?.trim();
  if (!role) return undefined;
  if (/\bcameo\b/i.test(role)) return "Cameo";
  if (/\bguest(?: star)?\b|^ospite$/i.test(role)) return "Ospite";
  if (/\b(?:host|presenter)\b|^conduttor[ea]$/i.test(role)) return "Conduzione";
  if (/^(?:self|himself|herself|themselves|sé stess[oa])$/i.test(role)) return "Sé stesso/a";
  if (/^(?:lead(?: role)?|main role|protagonista)$/i.test(role)) return "Protagonista";
  if (/^(?:supporting(?: role)?|ruolo secondario)$/i.test(role)) return "Ruolo secondario";
  return undefined;
}

export type ActorWork = Drama & { character?: string; format: "drama" | "film" | "variety" };
export type ActorDetails = {
  original_name?: string;
  birth_name?: string;
  biography?: string;
  birthday?: string;
  place_of_birth?: string;
  profile_path?: string;
  also_known_as?: string[];
  works: ActorWork[];
  otherWorks: ActorWork[];
};

export type CatalogTitle = Drama & { movie?: boolean; catalogEpisodeCount?: number; italianPlatformNames?: string[] };
export type NewsTitle = CatalogTitle & { localizedOverview?: string; castNames?: string[]; category?: Exclude<NewsCategory, "Tutte"> };
export type NewsFilters = { regions: string[]; section: string; period: string; genre: string; providers: string[] };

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
      popularity: item.popularity,
      title: item.name || item.original_name || "Titolo sconosciuto",
      originalTitle: item.original_name,
      country: item.origin_country?.map(regionName).join(", ") || "",
      episodes: 16,
      image: imageUrl(item.poster_path || ""),
      backdrop: imageUrl(item.backdrop_path || item.poster_path || "", "w780"),
      description: item.overview || "Trama non disponibile.",
      firstAir: item.first_air_date || "",
      voteCount: item.vote_count,
      score: item.vote_average ? item.vote_average.toFixed(1) : "",
    };
  }

  async function resolveSectionKeywords(section: string, signal: AbortSignal) {
    if (section !== "bl" && section !== "gl") return [];
    const group = section === "bl" ? "boy" : "girl";
    const query = `${group}s love`;
    const cached = keywordCache.get(query);
    if (cached) return cached;
    const pages = await Promise.all([query, `${group}'s love`].map((name) =>
      request<TmdbPage<Keyword>>("/search/keyword", { query: name }, signal)
    ));
    const exact = new RegExp(`^${group} ?s love$`, "i");
    const ids = [...new Set(pages.flatMap(({ results }) => results
      .filter(({ name }) => exact.test(name.trim().replace(/['’]/g, ""))).map(({ id }) => id)))];
    if (ids.length) keywordCache.set(query, ids);
    return ids;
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
    if (!filters.year && !filters.yearEnd && !filters.season) return undefined;
    const year = String(filters.year ? Number(filters.year) : new Date().getFullYear()).padStart(4, "0");
    const quarters: Record<string, [string, string]> = {
      winter: ["01-01", "03-31"],
      spring: ["04-01", "06-30"],
      summer: ["07-01", "09-30"],
      fall: ["10-01", "12-31"],
    };
    const [start, end] = quarters[filters.season] || ["01-01", "12-31"];
    const lastYear = filters.yearEnd.padStart(4, "0");
    return [filters.yearEnd && !filters.year ? "0001-01-01" : `${year}-${start}`, `${filters.yearEnd ? lastYear : year}-${end}`];
  }

  async function queryPage(query: string, filters: CatalogFilters, page: number, signal: AbortSignal, titleLanguage: TitleLanguage = "international"): Promise<CatalogPage<CatalogTitle>> {
    const pickedGenres = filters.genre.split("|").filter(Boolean);
    const [keywordGroups, sectionKeywords] = await Promise.all([
      Promise.all(pickedGenres.map((genre) => resolveKeywords(genre, signal))),
      resolveSectionKeywords(filters.section, signal),
    ]);
    const episodeFilter = filters.section !== "film" && Boolean(filters.minEpisodes || filters.maxEpisodes);
    const durationFilter = Boolean(filters.minRuntime || filters.maxRuntime);
    const matchesRange = (value: number | undefined, min: string, max: string) =>
      typeof value === "number" && Number.isFinite(value) && value > 0 &&
      (!min || value >= Number(min)) && (!max || value <= Number(max));
    const genreKeywords = [...new Set(keywordGroups.flat())];
    if (["bl", "gl"].includes(filters.section) && !sectionKeywords.length) return { results: [], hasMore: false };

    const movie = filters.section === "film";
    const mode = movie ? "movie" : "tv";
    const filmGenres: Record<string, string> = { "10765": "14|878", "10759": "28|12", "10768": "10752" };
    const genreGroups = pickedGenres.filter((genre) => Number(genre)).map((genre) => movie ? filmGenres[genre] || genre : genre);
    const providerIds = filters.provider.split("|").filter(Boolean);
    const offerModes = filters.availability === "free" ? ["free", "ads"] as const :
      filters.availability === "subscription" ? ["flatrate"] as const :
        ["flatrate", "free", "ads", "rent", "buy"] as const;
    const checkOffers = Boolean(providerIds.length || filters.availability);
    const range = dateRange(filters);
    const featured = filters.sort === catalogDefaults.sort;
    const releasedBrowse = !query && !filters.status && (featured || filters.sort === "first_air_date.desc");
    const now = new Date();
    const today = localDateString(now);
    const recent = new Date(now);
    recent.setDate(recent.getDate() - 365);
    const earliest = range?.[0] ?? (releasedBrowse && featured ? localDateString(recent) : undefined);
    const allowFuture = /(^|\|)[12]($|\|)/.test(filters.status) || Number(filters.year) > now.getFullYear();
    const latest = !query && !allowFuture && (!range || range[1] > today) ? today : range?.[1];
    if (earliest && latest && earliest > latest) return { results: [], hasMore: false };
    const regions = filters.country ? [...new Set(filters.country.split("|").flatMap((country) => country === "other" ? otherAsianRegions : [country]))] : asianRegions;
    const dateField = movie ? "primary_release_date" : "first_air_date";
    const keywords = sectionKeywords.length ? sectionKeywords : genreKeywords;
    const params: Record<string, string> = { page: String(page), language: titleLanguage === "italian" ? "it-IT" : "en-US" };
    if (query) {
      params.query = query;
    } else {
      const sort = featured ? "popularity.desc" : filters.sort;
      params.sort_by = movie ? sort.replace("first_air_date", "primary_release_date") : sort;
      params.with_origin_country = regions.join("|");
      if (genreGroups.length && genreGroups.every((group) => !group.includes("|"))) params.with_genres = genreGroups.join(",");
      if (filters.section === "anime") params.with_genres = [params.with_genres, "16"].filter(Boolean).join(",");
      if (filters.minScore) params["vote_average.gte"] = filters.minScore;
      params.without_genres = (movie ? excludedFilmGenres : excludedSeriesGenres.filter((id) => filters.section !== "anime" || id !== 16)).join(",");
      if (!movie) params.without_keywords = excludedSeriesKeywords;
      if (!movie && filters.status) params.with_status = filters.status;
      if (keywords.length) params.with_keywords = keywords.join("|");
      if (checkOffers) {
        params.watch_region = watchRegion;
        if (filters.provider) params.with_watch_providers = filters.provider;
        if (filters.availability) params.with_watch_monetization_types = offerModes.join("|");
      }
      if (earliest) params[`${dateField}.gte`] = earliest;
      if (latest) params[`${dateField}.lte`] = latest;
      const minimumVotes = allowFuture ? 0
        : filters.sort === "vote_average.desc" ? 50
        : featured ? 25
        : filters.genre || filters.country || filters.minScore ? 15
        : 8;
      if (minimumVotes) params["vote_count.gte"] = String(minimumVotes);
    }

    type CatalogResult = TmdbTvItem & { title?: string; original_title?: string; release_date?: string };
    const path = `/${query ? "search" : "discover"}/${mode}`;
    let data = await request<TmdbPage<CatalogResult>>(path, params, signal);
    const normalized = normalizeCatalogSearch(query);
    if (query && page === 1 && data.results.length === 0 && normalized && normalized !== query.toLocaleLowerCase("it")) {
      data = await request<TmdbPage<CatalogResult>>(path, { ...params, query: normalized }, signal);
      // A fallback query has a distinct result sequence. Avoid mixing pages from both searches.
      data.total_pages = 1;
    }
    const selectedKeywordGroups = keywordGroups.filter((group) => group.length > 0);
    const needsKeywords = sectionKeywords.length > 0 || selectedKeywordGroups.length > 1 || (query && genreKeywords.length > 0);
    const extraFields = [
      ...(needsKeywords ? ["keywords"] : []),
      ...(checkOffers ? ["watch/providers"] : []),
    ];
    const statuses = filters.status.split("|").map((status) => broadcastStatusNames[status]);
    const matchCountry = (codes: string[] = []) => codes.some((code) => regions.includes(code));
    const detailsNeeded = episodeFilter || durationFilter || filters.section === "special" || extraFields.length || (query && filters.status && !movie);
    const candidates = data.results.filter((item) => {
      const ids = item.genre_ids || [];
      const date = item.release_date || item.first_air_date;
      const browseQuality = Boolean(query) || allowFuture ||
        Boolean((item.poster_path || item.backdrop_path) && item.overview && item.overview.trim().length >= 20 && date);
      return browseQuality &&
        (movie ? !ids.some((id) => excludedFilmGenres.includes(id)) || Boolean(query)
          : isNarrativeSeries(ids) || ((Boolean(query) || filters.section === "anime") && ids.includes(16) && !ids.some((id) => [99, 10762, 10763, 10764, 10767].includes(id)))) &&
        genreGroups.every((group) => group.split("|").some((id) => ids.includes(Number(id)))) &&
        (!filters.minScore || (item.vote_average ?? 0) >= Number(filters.minScore)) &&
        (!earliest || (date && date >= earliest)) && (!latest || (date && date <= latest)) &&
        (movie && !item.origin_country?.length || matchCountry(item.origin_country));
    });
    const results = await Promise.all(candidates.map(async (item): Promise<CatalogTitle | null> => {
      let countries = item.origin_country;
      let episodeCount: number | undefined;
      let runtime: number | undefined;
      let italianPlatformNames: string[] | undefined;
      if (detailsNeeded || (movie && !countries?.length)) {
        const detail = await request<TvFilters & {
          type?: string;
          number_of_episodes?: number;
          episode_run_time?: number[];
          runtime?: number;
          production_countries?: { iso_3166_1: string }[];
        }>(`/${mode}/${item.id}`, {
          language: "en-US",
          ...(extraFields.length ? { append_to_response: extraFields.join(",") } : {}),
        }, signal);
        episodeCount = detail.number_of_episodes;
        runtime = movie ? detail.runtime : detail.episode_run_time?.find((minutes) => minutes > 0);
        if (episodeFilter && !matchesRange(episodeCount, filters.minEpisodes, filters.maxEpisodes)) return null;
        if (durationFilter && !matchesRange(runtime, filters.minRuntime, filters.maxRuntime)) return null;
        if (filters.section === "special" && !["Miniseries", "Special"].includes(detail.type || "")) return null;
        if (query && filters.status && !movie && !statuses.includes(detail.status || "")) return null;
        if (needsKeywords) {
          const ids = (detail.keywords?.results || detail.keywords?.keywords || []).map(({ id }) => id);
          if ([...selectedKeywordGroups, sectionKeywords].some((group) => group.length && !group.some((id) => ids.includes(id)))) return null;
        }
        if (checkOffers) {
          const offers = detail["watch/providers"]?.results?.[watchRegion];
          const matching = offerModes.flatMap((mode) => offers?.[mode] || [])
            .filter(({ provider_id }) => !providerIds.length || providerIds.includes(String(provider_id)));
          if (!matching.length) return null;
          italianPlatformNames = providerDisplayNames(matching.flatMap(({ provider_name }) => provider_name ? [provider_name] : []));
        }
        if (movie && !countries?.length) countries = detail.production_countries?.map(({ iso_3166_1 }) => iso_3166_1);
      }
      if (!matchCountry(countries)) return null;
      return { ...mapDrama({ ...item, origin_country: countries, name: item.title || item.name,
        original_name: item.original_title || item.original_name, first_air_date: item.release_date || item.first_air_date }),
        ...(episodeCount && { episodes: episodeCount, catalogEpisodeCount: episodeCount }),
        ...(movie && { episodes: 1 }), runtime, movie, italianPlatformNames };
    }));
    const visibleResults = results.filter((item): item is CatalogTitle => item !== null &&
      (Boolean(query) || allowFuture || ((item.voteCount || 0) >= (featured ? 25 : 8) &&
        (!item.firstAir || item.firstAir <= today))));
    if (query) {
      const rank = (item: CatalogTitle) => {
        const titles = [item.title, item.originalTitle].filter(Boolean).map((t) => normalizeCatalogSearch(t as string));
        if (titles.some((t) => t === normalized)) return 0;
        if (titles.some((t) => t.startsWith(normalized))) return 1;
        return 2;
      };
      visibleResults.sort((a, b) => rank(a) - rank(b) ||
        (b.popularity || 0) - (a.popularity || 0) ||
        (b.voteCount || 0) - (a.voteCount || 0));
    }
    if (!query && filters.sort === "vote_average.desc") {
      visibleResults.sort((a, b) => weightedRating(Number(b.score || 0), b.voteCount || 0) -
        weightedRating(Number(a.score || 0), a.voteCount || 0));
    }
    return { results: visibleResults, hasMore: page < Math.min(data.total_pages, TMDB_MAX_PAGE) };
  }

  async function searchActors(query: string, page: number, signal: AbortSignal): Promise<CatalogPage<CastMember>> {
    const people = await request<TmdbPage<PersonItem>>("/search/person", { query, page: String(page), language: "en-US" }, signal);
    return {
      results: people.results.filter((person) => person.known_for_department === "Acting").map((person) => ({
        id: person.id,
        name: person.name,
        original_name: person.original_name,
        profile_path: person.profile_path || "",
        knownFor: (person.known_for || []).filter((work) => work.media_type === "tv" && isAsianDrama(work)).slice(0, 2).map((work) => work.name || work.original_name).filter(Boolean).join(" · "),
      })),
      hasMore: page < Math.min(people.total_pages, TMDB_MAX_PAGE),
    };
  }

  async function featuredActors(dramas: Drama[], signal: AbortSignal): Promise<CatalogPage<CastMember>> {
    const casts = await Promise.allSettled(dramas.slice(0, 4).map(async (drama) => {
      const { cast } = await request<{ cast: CastMember[] }>(`/tv/${drama.id}/credits`, { language: "en-US" }, signal);
      return (cast || []).filter(({ id }) => id).slice(0, 3).map((actor) => ({ ...actor, knownFor: drama.title }));
    }));
    if (casts.length && casts.every((result) => result.status === "rejected")) throw new Error("Cast non disponibile");
    const actors = casts.flatMap((result) => result.status === "fulfilled" ? result.value : []);
    return { results: [...new Map(actors.map((actor) => [actor.id, actor])).values()], hasMore: false };
  }

  async function actorDetails(id: number, signal: AbortSignal): Promise<ActorDetails> {
    type Credit = TmdbTvItem & { character?: string };
    type FilmCredit = Credit & { title?: string; original_title?: string; release_date?: string };
    const detail = await request<Omit<ActorDetails, "works" | "otherWorks"> & {
      tv_credits?: { cast: Credit[] };
      movie_credits?: { cast: FilmCredit[] };
    }>(`/person/${id}`, { append_to_response: "tv_credits,movie_credits", language: "en-US" }, signal);
    let biography = detail.biography || "";
    try {
      const italian = await request<{ biography?: string }>(`/person/${id}`, { language: "it-IT" }, signal);
      if (italian.biography?.trim()) biography = italian.biography;
      else if (biography.trim()) {
        const chunks = biography.match(/[\s\S]{1,900}(?:\s|$)/g) || [biography];
        const translated = await Promise.all(chunks.map(async (chunk) => {
          const res = await fetch("https://" + ["translate", "googleapis", "com"].join(".") +
            "/translate_a/single?client=gtx&sl=auto&tl=it&dt=t&q=" + encodeURIComponent(chunk), { signal });
          if (!res.ok) return chunk;
          const data = await res.json();
          return Array.isArray(data?.[0]) ? data[0].map((part: any) => part[0]).join("") : chunk;
        }));
        biography = translated.join(" ");
      }
    } catch {}
    const tvCredits = detail.tv_credits?.cast || [];
    const toWorks = (credits: Credit[], format: ActorWork["format"]): ActorWork[] =>
      [...new Map(credits.map((item) => [item.id, item])).values()]
        .map((item) => ({ ...mapDrama(item), character: item.character, format,
          ...(format === "film" ? { movie: true, episodes: 1 } : {}) }))
        .sort((a, b) => (b.firstAir || "").localeCompare(a.firstAir || ""));
    const films = (detail.movie_credits?.cast || []).filter((item) =>
      !item.genre_ids?.some((genre) => excludedFilmGenres.includes(genre)))
      .map((item) => ({ ...item, name: item.title, original_name: item.original_title, first_air_date: item.release_date }));
    const variety = tvCredits.filter((item) => item.origin_country?.some((country) => asianRegions.includes(country)) &&
      item.genre_ids?.some((genre) => genre === 10764 || genre === 10767));
    return {
      ...detail,
      biography,
      place_of_birth: detail.place_of_birth?.replace(/\bSouth Korea\b|\bRepublic of Korea\b/gi, "Corea del Sud"),
      works: toWorks(tvCredits.filter(isAsianDrama), "drama"),
      otherWorks: [...toWorks(films, "film"), ...toWorks(variety, "variety")],
    };
  }

  async function newsPlatforms(signal: AbortSignal) {
    const lists = await Promise.all(["tv", "movie"].map((mode) =>
      request<{ results: { provider_id: number; provider_name: string }[] }>(
        `/watch/providers/${mode}`, { watch_region: watchRegion }, signal)
    ));
    const available = lists.flatMap(({ results }) => results);
    const requested = [...platforms, ...["iQIYI", "WeTV", "YOUKU", "GagaOOLala"].map((label) => ({ label, value: "" }))];
    return requested.map(({ label, value }) => {
      const match = available.find(({ provider_id, provider_name }) =>
        (value && String(provider_id) === value) || provider_name.toLowerCase() === label.toLowerCase());
      return { label, value: match ? String(match.provider_id) : "" };
    });
  }

  async function newsPage(filters: NewsFilters, category: NewsCategory, page: number, signal: AbortSignal): Promise<CatalogPage<NewsTitle>> {
    if (category === "Tutte") {
      const categories = ["Uscite", "Annunci", "Cast", "On Air", "Trailer"] as const;
      const pages = await Promise.all(categories.map(async (kind) => ({
        kind, ...await newsPage(filters, kind, page, signal),
      })));
      return {
        results: pages.flatMap(({ kind, results }) => results.map((item) => ({ ...item, category: kind }))),
        hasMore: pages.some(({ hasMore }) => hasMore),
      };
    }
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
    const recent = new Date(today);
    recent.setDate(today.getDate() - 44);
    const nextMonth = new Date(today);
    nextMonth.setDate(today.getDate() + 30);
    if (filters.period === "upcoming") end.setTime(nextMonth.getTime());
    const low = filters.period === "upcoming" ? futureStart : filters.period ? localDateString(start) : "";
    const high = filters.period ? localDateString(end) : "";
    const movie = filters.section === "film";
    if (movie && category === "On Air") return { results: [], hasMore: false };
    const mode = movie ? "movie" : "tv";
    const dateField = movie ? "primary_release_date" : "first_air_date";
    const filmGenres: Record<string, string> = { "10765": "14|878", "10759": "28|12", "10768": "10752" };
    const genreId = Number(filters.genre) ? (movie ? filmGenres[filters.genre] || filters.genre : filters.genre) : "";
    const keywordIds = await resolveKeywords(filters.genre, signal);
    const sectionKeywords = await resolveSectionKeywords(filters.section, signal);
    if (["bl", "gl"].includes(filters.section) && !sectionKeywords.length) return { results: [], hasMore: false };

    const upcoming = category === "Annunci" || category === "Cast" || filters.period === "upcoming";
    const trailer = category === "Trailer";
    const onAir = category === "On Air";
    const params: Record<string, string> = { page: String(page), sort_by: upcoming ? `${dateField}.asc` : `${dateField}.desc` };
    const effectiveDate = onAir ? "air_date" : dateField;
    const minDate = upcoming ? (low > futureStart ? low : futureStart) : onAir ? low || now : low || (category === "Uscite" || trailer ? localDateString(recent) : "");
    const maxDate = category === "Uscite" && !upcoming ? (high && high < now ? high : now) : onAir ? high || now : high || (upcoming || trailer ? localDateString(nextMonth) : "");
    if (minDate) params[`${effectiveDate}.gte`] = minDate;
    if (maxDate) params[`${effectiveDate}.lte`] = maxDate;
    if (minDate && maxDate && minDate > maxDate) return { results: [], hasMore: false };
    const regions = filters.regions.length
      ? filters.regions.flatMap((region) => region === "other" ? otherAsianRegions : [region])
      : asianRegions;
    params.with_origin_country = regions.join("|");
    if (genreId) params.with_genres = genreId;
    if (filters.section === "drama") params.with_genres = [genreId, "18"].filter(Boolean).join(",");
    params.without_genres = (movie ? excludedFilmGenres : excludedSeriesGenres).join(",");
    if (!movie) params.without_keywords = excludedSeriesKeywords;
    if (filters.providers.length) {
      params.watch_region = watchRegion;
      params.with_watch_providers = filters.providers.join("|");
    }
    if (onAir) params.with_status = "0";
    if (keywordIds.length) params.with_keywords = keywordIds.join("|");
    else if (sectionKeywords.length) params.with_keywords = sectionKeywords.join("|");

    const data = await request<TmdbPage<TmdbTvItem & { title?: string; original_title?: string; release_date?: string }>>(`/discover/${mode}`, params, signal);
    const matchRegions = (countries: string[]) => countries.some((country) => regions.includes(country));
    const candidates = data.results.filter((item) => movie
      ? !item.genre_ids?.some((id) => excludedFilmGenres.includes(id))
      : matchRegions(item.origin_country || []) && isNarrativeSeries(item.genre_ids));
    const mapped = await Promise.all(candidates.map(async (item): Promise<NewsTitle | null> => {
      const drama = {
        ...mapDrama({ ...item, name: item.title || item.name, original_name: item.original_title || item.original_name, first_air_date: item.release_date || item.first_air_date }),
        localizedOverview: item.overview?.trim(),
      };
      if (movie) {
        const detail = await request<{
          credits?: { cast: { name: string }[] };
          production_countries?: { iso_3166_1: string }[];
          videos?: { results: { site: string; type: string; key: string }[] };
        }>(`/movie/${item.id}`, category === "Trailer" ? { append_to_response: "videos" } : category === "Cast" ? { append_to_response: "credits" } : {}, signal);
        const countries = item.origin_country?.length ? item.origin_country : detail.production_countries?.map((country) => country.iso_3166_1) || [];
        if (!matchRegions(countries)) return null;
        const trailerKey = detail.videos?.results?.find((video) => video.site === "YouTube" && ["Trailer", "Teaser"].includes(video.type))?.key;
        if (category === "Trailer" && !trailerKey) return null;
        const castNames = detail.credits?.cast.slice(0, 3).map(({ name }) => name);
        if (category === "Cast" && !castNames?.length) return null;
        return { ...drama, movie: true, episodes: 1, country: countries.map(regionName).join(", "), trailerKey, castNames };
      }
      const extra = [
        ...(category === "Trailer" ? ["videos"] : []),
        ...(category === "Cast" ? ["credits"] : []),
        ...(sectionKeywords.length && keywordIds.length ? ["keywords"] : []),
      ];
      if (!extra.length && !onAir && filters.section !== "special") return drama;
      const detail = await request<TvFilters & {
        credits?: { cast: { name: string }[] };
        type?: string;
        next_episode_to_air?: { air_date: string; episode_number: number };
        last_episode_to_air?: { air_date: string; episode_number: number };
        videos?: { results: { site: string; type: string; key: string }[] };
      }>(`/tv/${item.id}`, { language: "en-US", ...(extra.length ? { append_to_response: extra.join(",") } : {}) }, signal);
      if (filters.section === "special" && !["Miniseries", "Special"].includes(detail.type || "")) return null;
      if (sectionKeywords.length && keywordIds.length && !detail.keywords?.results?.some(({ id }) => sectionKeywords.includes(id))) return null;
      if (category === "Cast") {
        const castNames = detail.credits?.cast.slice(0, 3).map(({ name }) => name);
        return castNames?.length ? { ...drama, castNames } : null;
      }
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

  async function dramaPoster(id: number, signal: AbortSignal) {
    const { poster_path } = await request<TmdbTvItem>(`/tv/${id}`, {}, signal);
    return poster_path ? imageUrl(poster_path, "w342") : "";
  }

  async function editorialDrama(id: number, signal: AbortSignal): Promise<Drama | null> {
    const item = await request<TmdbTvItem & { genres?: { id: number }[]; number_of_episodes?: number }>(
      `/tv/${id}`, { language: "en-US" }, signal);
    const metadata = { ...item, genre_ids: item.genres?.map(({ id }) => id) ?? item.genre_ids };
    const drama = mapDrama(metadata);
    return isReleasedAsianDrama(drama, localDateString(new Date())) ? { ...drama, episodes: item.number_of_episodes || 16 } : null;
  }

  async function moodDramas(genre: string, signal: AbortSignal) {
    const pages = await Promise.all([1, 2, 3].map((page) =>
      queryPage("", { ...catalogDefaults, genre, sort: "popularity.desc" }, page, signal)));
    const today = localDateString(new Date());
    return [...new Map(pages.flatMap(({ results }) => results)
      .filter((drama) => drama.firstAir && drama.firstAir <= today &&
        Number(drama.score || 0) >= 7 && (drama.voteCount || 0) >= 30 &&
        !(drama.genreIds || []).includes(10766) &&
        (!drama.episodes || drama.episodes <= 100))
      .map((drama) => [drama.id, drama])).values()];
  }

  // Ruota Sakura: recenti (ultimi ~3 anni), sempre completi (stato Terminata),
  // tra i più visti (popolarità), con i filtri qualità del catalogo e Corea in maggioranza.
  async function wheelDramas(signal: AbortSignal): Promise<Drama[]> {
    const year = new Date().getFullYear();
    const base = { ...catalogDefaults, status: "3", sort: "popularity.desc",
      year: String(year - 2), yearEnd: String(year), minScore: "7" };
    const pages = await Promise.all([
      queryPage("", { ...base, country: "KR" }, 1, signal),
      queryPage("", { ...base, country: "KR" }, 2, signal),
      queryPage("", { ...base, country: "CN|JP|TH|TW" }, 1, signal),
    ]);
    const latinTitle = (title: string) => /[A-Za-zÀ-ÿ]/.test(title) && !/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\u0e00-\u0e7f]/.test(title);
    const clean = (dramas: Drama[]) => dramas.filter((drama) =>
      (drama.image || drama.backdrop) && latinTitle(drama.title) &&
      Number(drama.score || 0) >= 7.3 && (drama.voteCount || 0) >= 50 &&
      !(drama.genreIds || []).includes(10766));
    const korean = clean([...pages[0].results, ...pages[1].results]);
    const others = clean(pages[2].results);
    const pool = [...new Map([...korean, ...others.slice(0, Math.floor(korean.length / 2))]
      .map((drama) => [drama.id, drama])).values()];
    return pool.slice(0, 48);
  }

  async function italianProviders(id: number, signal: AbortSignal) {
    type Offer = { provider_name: string };
    const { results } = await request<{ results: { IT?: { flatrate?: Offer[]; free?: Offer[]; ads?: Offer[] } } }>(
      `/tv/${id}/watch/providers`, {}, signal);
    const offers = results?.IT;
    return providerDisplayNames([...(offers?.flatrate || []), ...(offers?.free || []), ...(offers?.ads || [])]
      .map(({ provider_name }) => provider_name).filter(Boolean));
  }

  async function episodeSchedule(id: number, signal: AbortSignal) {
    type Episode = { season_number: number; episode_number: number; air_date: string };
    const detail = await request<{ next_episode_to_air?: Episode; last_episode_to_air?: Episode; number_of_episodes?: number }>(`/tv/${id}`, {}, signal);
    return { next: detail.next_episode_to_air, last: detail.last_episode_to_air, episodes: detail.number_of_episodes };
  }

  async function loadSeasonEpisodes(id: number, season: number, signal: AbortSignal) {
    const data = await request<{ episodes?: {
      episode_number: number; name?: string; air_date?: string; runtime?: number;
    }[] }>(`/tv/${id}/season/${season}`, {}, signal);
    return data.episodes || [];
  }

  async function loadSeasons(id: number, signal: AbortSignal) {
    const data = await request<{ seasons?: { season_number: number; air_date: string | null; episode_count?: number }[] }>(`/tv/${id}`, {}, signal);
    return data.seasons || [];
  }

  const viewingCache = new Map<number, { throughEpisode: number; metadata: Awaited<ReturnType<typeof fetchViewingMetadata>> }>();

  async function fetchViewingMetadata(id: number, throughEpisode: number, signal: AbortSignal) {
    type Season = { season_number: number; episode_count: number };
    const detail = await request<{ type?: string; genres?: { id: number }[]; seasons?: Season[] }>(`/tv/${id}`, {}, signal);
    const format: "drama" | "miniseries" | "other" | "unknown" = !detail.type ? "unknown" : detail.genres?.some(({ id }) => id === 16) ? "other"
      : detail.type === "Miniseries" ? "miniseries" : detail.type === "Scripted" ? "drama" : "other";
    const minutes: Record<number, number> = {};
    let offset = 0;
    let complete = true;
    const seasons = (detail.seasons || []).filter(({ season_number }) => season_number > 0)
      .sort((a, b) => a.season_number - b.season_number);
    for (const season of seasons) {
      if (offset >= throughEpisode) break;
      try {
        const episodes = await loadSeasonEpisodes(id, season.season_number, signal);
        for (const { episode_number, runtime } of episodes || []) {
          if (runtime && runtime > 0) minutes[offset + episode_number] = runtime;
        }
      } catch (error) {
        if (signal.aborted) throw error;
        complete = false;
      }
      offset += season.episode_count;
    }
    const metadata = { format, hasGenres: Boolean(detail.genres?.length), minutes };
    if (complete) viewingCache.set(id, { throughEpisode, metadata });
    return metadata;
  }

  async function viewingMetadata(id: number, throughEpisode: number, signal: AbortSignal) {
    const cached = viewingCache.get(id);
    return cached && cached.throughEpisode >= throughEpisode
      ? cached.metadata : fetchViewingMetadata(id, throughEpisode, signal);
  }

  return { queryPage, searchActors, actorDetails, featuredActors, mapDrama, newsPage, newsPlatforms, dramaPoster, editorialDrama, moodDramas, wheelDramas, italianProviders, episodeSchedule, loadSeasons, loadSeasonEpisodes, viewingMetadata };
}
