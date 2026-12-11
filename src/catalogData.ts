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
      if (genreId) params.with_genres = String(genreId);
      else if (keywords.length) params.with_keywords = keywords.join("|");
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
      return { results: data.results.map(mapDrama), hasMore: page < Math.min(data.total_pages, TMDB_MAX_PAGE) };
    }

    // TMDB text searches do not accept discover filters. Apply cheap metadata checks
    // first, then request details only for candidates requiring status, keywords or providers.
    const tv = await request<TmdbPage<TmdbTvItem>>("/search/tv", { ...pageParams, query }, signal);
    const candidates = tv.results.filter((item) =>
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

  return { queryPage, searchActors, loadCountries, mapDrama };
}
