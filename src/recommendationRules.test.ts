import assert from "node:assert/strict";
import test from "node:test";
import { completedIds, sakuraDay, sakuraPicks, dailyIndex, pickReason, pickWeightedIndex, providerDisplayName, providerDisplayNames, weightedRating } from "./recommendationRules.ts";

test("daily spotlight is stable during the day and rotates across dates", () => {
  assert.equal(dailyIndex("2026-12-12", 12), dailyIndex("2026-12-12", 12));
  const week = new Set(Array.from({ length: 7 }, (_, offset) =>
    dailyIndex(`2026-12-${String(12 + offset).padStart(2, "0")}`, 12)));
  assert.ok(week.size > 1);
});

test("weighted rating does not let two 10/10 votes beat a proven hit", () => {
  assert.ok(weightedRating(8.8, 2000) > weightedRating(10, 2));
});

test("weighted picker can choose beyond the first candidate", () => {
  assert.equal(pickWeightedIndex([1, 1, 1], () => 0.99), 2);
  assert.equal(pickWeightedIndex([0, 0], () => 0.6), 1);
});

test("provider variants are deduplicated for display", () => {
  assert.deepEqual(
    providerDisplayNames(["Prime Video", "Prime Video with Ads", "Rakuten Viki", "Viki"]),
    ["Prime Video", "Viki"],
  );
});

test("provider variants share one display name", () => {
  assert.equal(providerDisplayName("Prime Video with Ads"), "Prime Video");
  assert.equal(providerDisplayName("Amazon Prime Video"), "Prime Video");
});

test("pick reasons vary by title instead of one generic sentence", () => {
  const reasons = new Set(Array.from({ length: 12 }, (_, index) =>
    pickReason({ id: index + 1, score: "8.7", voteCount: 800, firstAir: "2026-01-01" })));
  assert.ok(reasons.size > 1);
});

test("Sakura uses only completed titles from the supplied public collection", () => {
  const dramas = [1, 2, 3, 4].map(id => ({ id, episodes: id === 3 ? 0 : 10 }));
  assert.deepEqual(completedIds(dramas, {
    1: { watched: 10 }, 2: { watched: 9 }, 3: { watched: 0 }, 5: { watched: 20 },
  }), [1]);
});

test("Sakura rotation covers every title before repeating and ignores input order", () => {
  for (const size of [0, 1, 2, 3, 4, 5, 12, 31, 120]) {
    const pool = Array.from({ length: size }, (_, i) => ({ id: i + 1 }));
    const cycle = [];
    for (let day = 20100; day < 20100 + Math.ceil(size / 3) + 1; day++) {
      const picks = sakuraPicks(pool, day);
      assert.deepEqual(picks, sakuraPicks([...pool, ...pool].reverse(), day));
      assert.equal(new Set(picks.map(d => d.id)).size, Math.min(3, size));
      cycle.push(...picks.map(d => d.id));
    }
    assert.equal(new Set(cycle.slice(0, size)).size, size);
  }
});

test("Sakura changes day at midnight in Italy in summer and winter", () => {
  for (const time of ["2026-07-01T22:00:00Z", "2026-12-01T23:00:00Z"]) {
    const midnight = new Date(time);
    assert.equal(sakuraDay(midnight), sakuraDay(new Date(midnight.getTime() - 1)) + 1);
  }
});
