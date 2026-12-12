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

export function providerDisplayNames(names: readonly string[]): string[] {
  return [...new Set(names.map((name) => {
    const trimmed = name.trim();
    return providerAliases[trimmed.toLocaleLowerCase("it")] || trimmed;
  }).filter(Boolean))];
}
