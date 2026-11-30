import { test } from "node:test";
import assert from "node:assert/strict";
import { ordinalIn } from "./badge-facts.ts";

test("ordinalIn finds the ordinal a badge prints, from the words that carry it", () => {
  assert.deepEqual(ordinalIn("Ranked 1st at St. Francis School, Deoghar."), { n: "1", suffix: "st" });
  assert.deepEqual(ordinalIn("96th percentile"), { n: "96", suffix: "th" });
  assert.equal(ordinalIn("Highest scorer"), undefined);
  assert.equal(ordinalIn("Top 10 finish"), undefined);
});
