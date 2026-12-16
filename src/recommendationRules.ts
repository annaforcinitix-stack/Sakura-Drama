export function hashString(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function dailyIndex(date: string, length: number, salt = "sakura"): number {
  if (length <= 0) return -1;
  return hashString(`${salt}:${date}`) % length;
}

export function weightedRating(score = 0, votes = 0, priorVotes = 50, priorScore = 7): number {
  const safeVotes = Math.max(0, votes);
  return (safeVotes / (safeVotes + priorVotes)) * score +
    (priorVotes / (safeVotes + priorVotes)) * priorScore;
}

export function pickWeightedIndex(weights: readonly number[], random = Math.random): number {
  if (!weights.length) return -1;
  const safeWeights = weights.map((weight) => Number.isFinite(weight) && weight > 0 ? weight : 0);
  const total = safeWeights.reduce((sum, weight) => sum + weight, 0);
  if (total <= 0) return Math.min(weights.length - 1, Math.floor(random() * weights.length));
  let target = random() * total;
  for (let index = 0; index < safeWeights.length; index += 1) {
    target -= safeWeights[index];
    if (target < 0) return index;
  }
  return safeWeights.length - 1;
}

const providerAliases: Record<string, string> = {
  "amazon prime video": "Prime Video",
  "prime video": "Prime Video",
  "prime video with ads": "Prime Video",
  "amazon prime video with ads": "Prime Video",
  "netflix basic with ads": "Netflix",
  "netflix standard with ads": "Netflix",
  "disney plus": "Disney+",
  "rakuten viki": "Viki",
  "viki": "Viki",
};

export function providerDisplayName(name: string): string {
  const trimmed = name.trim();
  return providerAliases[trimmed.toLocaleLowerCase("it")] || trimmed;
}

export function providerDisplayNames(names: readonly string[]): string[] {
  return [...new Set(names.map(providerDisplayName).filter(Boolean))];
}

export function pickReason(drama: { id: number; score?: string; voteCount?: number; firstAir?: string },
  details = ""): string {
  const score = Number(drama.score || 0);
  const votes = drama.voteCount || 0;
  const year = Number(drama.firstAir?.slice(0, 4) || 0);
  const currentYear = new Date().getFullYear();
  const options = [
    ...(score >= 8.5 && votes >= 100 ? [`Molto amato dal pubblico: ${drama.score}/10 su TMDb.`] : []),
    ...(votes >= 500 ? ["Un titolo di cui si parla molto, con tantissimi voti."] : []),
    ...(year >= currentYear - 1 ? ["Tra le uscite recenti più seguite."] : []),
    ...(score >= 8 ? [`Voto alto su TMDb: ${drama.score}/10.`] : []),
    "Una scelta Sakura da scoprire.",
    "Nel catalogo asiatico più seguito del momento.",
  ];
  const reason = options[hashString(`reason:${drama.id}`) % options.length];
  return details ? `${details}. ${reason}` : reason;
}

const italianDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Rome" });

export function sakuraDay(now = new Date()) {
  return Math.floor(Date.parse(italianDate.format(now)) / 86400000);
}

export function completedIds(
  publicDramas: { id: number; episodes: number }[],
  tracker: Record<number, { watched: number }>,
) {
  return publicDramas.filter(d => d.episodes > 0 && tracker[d.id]?.watched >= d.episodes)
    .map(d => d.id);
}

// A stable permutation lets every viewer advance by three, even across a partial last group.
export function sakuraPicks<T extends { id: number }>(dramas: T[], day: number): T[] {
  const unique = new Map(dramas.filter(d => d && Number.isSafeInteger(d.id) && d.id > 0)
    .map(d => [d.id, d]));
  const pool = [...unique.values()].sort((a, b) =>
    hashString("sakura:" + a.id) - hashString("sakura:" + b.id) || a.id - b.id);
  if (pool.length <= 3) return pool;
  return [0, 1, 2].map(offset => pool[(day * 3 + offset) % pool.length]);
}

// Daily rotation: same order all day, new faces tomorrow.
export function dailyOrder<T extends { id: number }>(items: T[], day = sakuraDay()): T[] {
  return [...items].sort((a, b) =>
    hashString(day + ":sakura:" + a.id) - hashString(day + ":sakura:" + b.id) || a.id - b.id);
}
