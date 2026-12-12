import assert from "node:assert/strict";
import test from "node:test";
import { dailyIndex, pickWeightedIndex, providerDisplayNames, weightedRating } from "./recommendationRules.ts";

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
