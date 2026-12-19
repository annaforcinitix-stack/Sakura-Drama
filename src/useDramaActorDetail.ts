import { useEffect, useRef, useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import { providerModes } from "./appTypes";
import type { ActorSheet, CastMember, Drama, Prog, Provider } from "./appTypes";
import { dramaTags, isAsianDrama } from "./catalogData";
import { providerDisplayName } from "./recommendationRules";
import type { createCatalogApi, TmdbTvItem } from "./catalogData";
import type { useCommunityState } from "./useCommunityState";

type DramaActorDetailOptions = {
  titleLanguage: string;
  apiKey: string;
  tmdbUrl: string;
  getImg: (path: string, size?: string) => string;
  mapTmdb: (items: TmdbTvItem[]) => Drama[];
  catalogApi: ReturnType<typeof createCatalogApi>;
  community: ReturnType<typeof useCommunityState>;
  setMyDramas: Dispatch<SetStateAction<Drama[]>>;
  getP: (id: number) => Prog;
  saveDrama: (drama: Drama) => void;
  setP: (id: number, change: Partial<Prog> | ((progress: Prog) => Partial<Prog>)) => void;
};

export function useDramaActorDetail({
  titleLanguage, apiKey, tmdbUrl, getImg, mapTmdb, catalogApi, community,
  setMyDramas, getP, saveDrama, setP,
}: DramaActorDetailOptions) {
  const { setChatText, setChatEp, setChatSpoiler, setRevealedIds, setChatMsgs } = community;

  const [localizedTitle, setLocalizedTitle] = useState<{ id: number; title: string }>();
  const [detailArtwork, setDetailArtwork] = useState({ id: 0, url: "" });
  const [selected, setSelected] = useState<Drama | null>(null);
  const [dramaSection, setDramaSection] = useState("panoramica");
  const dramaListsDialog = useRef<HTMLDialogElement>(null);

  function showDramaSection(section: string, focus = false) {
    setDramaSection(section);
    window.requestAnimationFrame(() => {
      const panel = document.getElementById(`sk-drama-panel-${section}`);
      panel?.scrollIntoView({ block: "start" });
      if (focus) panel?.focus({ preventScroll: true });
    });
  }
  const selectedDramaTags = selected ? dramaTags(selected.genreIds, selected.keywordNames) : [];
  const displayedDramaTitle = selected && (titleLanguage === "original" ? selected.originalTitle || selected.title :
    titleLanguage === "italian" && localizedTitle?.id === selected.id ? localizedTitle.title || selected.title : selected.title);
  useEffect(() => {
    if (!selected?.id || titleLanguage !== "italian") return;
    const id = selected.id;
    const controller = new AbortController();
    fetch(`${tmdbUrl}/${selected.movie ? "movie" : "tv"}/${Math.abs(id)}/translations?api_key=${apiKey}`, { signal: controller.signal })
      .then(async (response) => response.ok ? response.json() : null)
      .then((data) => {
        if (controller.signal.aborted) return;
        const italian = data?.translations?.find((item: { iso_639_1: string }) => item.iso_639_1 === "it");
        const localized = italian?.data?.name || italian?.data?.title;
        setLocalizedTitle({ id, title: typeof localized === "string" ? localized.trim() : "" });
      }).catch(() => {});
    return () => controller.abort();
  }, [selected?.id, titleLanguage]);
  const [selectedActor, setSelectedActor] = useState<ActorSheet | null>(null);
  const [actorWorkFilter, setActorWorkFilter] = useState("all");
  const [lastActor, setLastActor] = useState<ActorSheet | null>(null);
    const translateToIt = async (txt: string): Promise<string> => {
    if (!txt || txt === "Trama non disponibile.") return txt;
    try {
      const res = await fetch("https://" + ["translate", "googleapis", "com"].join(".") + "/translate_a/single?client=gtx&sl=auto&tl=it&dt=t&q=" + encodeURIComponent(txt.slice(0, 900)));
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data?.[0])) {
          return data[0].map((part: any) => part[0]).join("");
        }
      }
    } catch {}
    return txt;
  };

  const enrichDrama = async (d: Drama): Promise<Drama> => {
    const movie = !!d.movie || d.id < 0;
    const mode = movie ? "movie" : "tv";
    const tmdbId = Math.abs(d.id);
    try {
      const [detRes, provRes, vidRes, credRes, revRes, simRes] = await Promise.all([
        fetch(tmdbUrl + "/" + mode + "/" + tmdbId + "?api_key=" + apiKey + "&language=it-IT&append_to_response=" +
          (movie ? "keywords,release_dates" : "content_ratings,keywords")),
        fetch(tmdbUrl + "/" + mode + "/" + tmdbId + "/watch/providers?api_key=" + apiKey),
        fetch(tmdbUrl + "/" + mode + "/" + tmdbId + "/videos?api_key=" + apiKey),
        fetch(tmdbUrl + "/" + mode + "/" + tmdbId + "/credits?api_key=" + apiKey),
        fetch(tmdbUrl + "/" + mode + "/" + tmdbId + "/reviews?language=en-US&api_key=" + apiKey),
        fetch(tmdbUrl + "/" + mode + "/" + tmdbId + "/recommendations?api_key=" + apiKey + "&language=en-US")
      ]);
      let next: any = { ...d, movie, ...(movie ? { episodes: 1 } : {}) };
      if (detRes.ok) {
        const det = await detRes.json();
        next.originalTitle = det.original_name || det.original_title || d.originalTitle;
        next.episodes = movie ? 1 : det.number_of_episodes || d.episodes || 16;
        next.runtime = movie ? det.runtime || d.runtime
          : det.episode_run_time?.find((minutes: number) => minutes > 0) || d.runtime;
        const italyRating = movie
          ? det.release_dates?.results?.find((item: { iso_3166_1: string }) => item.iso_3166_1 === "IT")
              ?.release_dates?.find((item: { certification?: string }) => item.certification?.trim())?.certification
          : det.content_ratings?.results?.find((item: { iso_3166_1: string }) => item.iso_3166_1 === "IT")?.rating;
        next.italyRating = typeof italyRating === "string" && italyRating.trim() ? italyRating.trim() : d.italyRating;
        next.broadcastStatus = det.status || d.broadcastStatus;
        next.nextAirDate = det.next_episode_to_air?.air_date;
        next.nextEpNum = det.next_episode_to_air?.episode_number;
        if (movie && det.release_date) next.firstAir = det.release_date;
        if (movie && !next.country && Array.isArray(det.production_countries)) {
          next.country = det.production_countries.map((country: { name?: string }) => country.name).filter(Boolean).join(", ");
        }
        if (det.overview && det.overview.trim()) {
          next.description = det.overview;
        } else if (next.description && next.description !== "Trama non disponibile.") {
          next.description = await translateToIt(next.description);
        }
        if (det.backdrop_path) next.backdrop = getImg(det.backdrop_path, "w780");
        if (det.poster_path && !next.image) next.image = getImg(det.poster_path);
        if (Array.isArray(det.genres) && det.genres.length) next.genreIds = det.genres.map((genre: { id: number }) => genre.id);
        const keywordList = det.keywords?.results || det.keywords?.keywords;
        if (Array.isArray(keywordList)) {
          next.keywordNames = keywordList.flatMap((keyword: { name?: unknown }) =>
            typeof keyword?.name === "string" ? [keyword.name] : []);
        }
        if (typeof det.vote_count === "number") next.voteCount = det.vote_count;
        if (det.vote_average) next.score = Number(det.vote_average).toFixed(1);
      }
      if (provRes.ok) {
        const prov = await provRes.json();
        const it = prov.results?.IT;
        if (it) {
          const seenProviders = new Set<string>();
          next.providers = (Object.keys(providerModes) as (keyof typeof providerModes)[]).flatMap((providerMode) =>
            ((it[providerMode] || []) as Provider[]).flatMap((provider) => {
              const provider_name = providerDisplayName(provider.provider_name || "");
              const key = `${provider_name}:${providerMode}`;
              if (!provider_name || seenProviders.has(key)) return [];
              seenProviders.add(key);
              return [{ ...provider, provider_name, mode: providerMode }];
            }));
          next.watchLink = it.link || "";
        }
      }
      if (vidRes.ok) {
        const vid = await vidRes.json();
        const tr = (vid.results || []).find((v: any) => v.site === "YouTube" && (v.type === "Trailer" || v.type === "Teaser"));
        if (tr) next.trailerKey = tr.key;
      }
      if (credRes.ok) {
        const cred = await credRes.json();
        next.cast = (cred.cast || []).map((c: any) => ({ id: c.id, name: c.name, original_name: c.original_name, profile_path: c.profile_path, character: c.character }));
      }
      if (revRes.ok) {
        const rev = await revRes.json();
        next.reviews = (rev.results || []).slice(0, 3).map((r: any) => ({ id: r.id, author: r.author, content: r.content, rating: r.author_details?.rating }));
      }
      if (simRes.ok) {
        const sim = await simRes.json();
        next.similar = movie
          ? mapTmdb(((sim.results || []) as any[]).filter((item) => item.poster_path).slice(0, 8)
              .map((item) => ({ ...item, name: item.title, original_name: item.original_title, first_air_date: item.release_date })))
              .map((item) => ({ ...item, movie: true, episodes: 1 }))
          : mapTmdb(((sim.results || []) as TmdbTvItem[]).filter((item) => item.poster_path && isAsianDrama(item)).slice(0, 8));
      }
      return next;
    } catch {}
    return d;
  };

  const actorRequest = useRef<AbortController | null>(null);
  useEffect(() => () => actorRequest.current?.abort(), []);

  const openActor = async (actor: CastMember) => {
    if (!actor.id) return;
    setActorWorkFilter("all");
    actorRequest.current?.abort();
    const controller = new AbortController();
    actorRequest.current = controller;
    const id = actor.id;
    setSelectedActor({ id, name: actor.name, originalName: actor.original_name, photo: getImg(actor.profile_path, "w185"), status: "loading" });
    try {
      const details = await catalogApi.actorDetails(id, controller.signal);
      if (controller.signal.aborted) return;
      setSelectedActor((current) => current?.id === id ? {
        ...current, details, originalName: details.original_name || current.originalName, photo: getImg(details.profile_path || actor.profile_path, "w342"), status: "ready",
      } : current);
    } catch {
      if (!controller.signal.aborted) setSelectedActor((current) => current?.id === id ? { ...current, status: "error" } : current);
    }
  };

  const openDrama = async (input: Drama, keepActor = false) => {
    // I film TMDB hanno id che possono coincidere con quelli delle serie:
    // dentro l'app (liste, tracker, discussione) usiamo l'id negativo.
    const isMovie = !!(input as Drama).movie || (input as { format?: string }).format === "film" || input.id < 0;
    const d: Drama = isMovie ? { ...input, id: -Math.abs(input.id), movie: true, episodes: 1 } : input;
    if (!keepActor) setLastActor(null);
    setDetailArtwork({ id: d.id, url: d.backdrop || d.image });
    setDramaSection("panoramica");
    setSelected(d);
    setChatText("");
    setChatEp("Generale");
    setChatSpoiler(false);
    setRevealedIds([]);
    setChatMsgs([]);
    const full = await enrichDrama(d);
    setSelected((curr) => (curr?.id === d.id ? full : curr));
    if (full.backdrop) {
      const url = full.backdrop;
      setDetailArtwork((current) => current.id === d.id && !current.url ? { id: d.id, url } : current);
    }
    setMyDramas((prev) => prev.map((x) => (x.id === d.id ? full : x)));
  };

  const toggleDramaWatchlist = (drama: Drama) => {
    const saved = getP(drama.id).watchlist;
    if (!saved) saveDrama(drama);
    setP(drama.id, { watchlist: !saved });
  };

  return {
    detailArtwork, selected, setSelected, dramaSection, dramaListsDialog,
    showDramaSection, selectedDramaTags, displayedDramaTitle,
    selectedActor, setSelectedActor, actorWorkFilter, setActorWorkFilter,
    lastActor, setLastActor,
    enrichDrama, openActor, openDrama, toggleDramaWatchlist,
  };
}
