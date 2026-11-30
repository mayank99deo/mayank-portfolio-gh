import { test } from "node:test";
import assert from "node:assert/strict";
import { badgeName, ordinalIn } from "./badge-facts.ts";

test("ordinalIn finds the ordinal a badge prints, from the words that carry it", () => {
  assert.deepEqual(ordinalIn("Ranked 1st at St. Francis School, Deoghar."), { n: "1", suffix: "st" });
  assert.deepEqual(ordinalIn("96th percentile"), { n: "96", suffix: "th" });
  assert.equal(ordinalIn("Highest scorer"), undefined);
  assert.equal(ordinalIn("Top 10 finish"), undefined);
});

test("a badge's name carries the words printed on it, so the visible text is in the name", () => {
  // nothing printed: name and title only
  assert.equal(badgeName("Liftoff", "KnowAi launch"), "Liftoff: KnowAi launch");
  // the printed words come from the fact: the whole value reads better than the bare ordinal
  assert.equal(
    badgeName("Ticket", "State scholarship", "96th", "96th percentile"),
    "Ticket: State scholarship, 96th percentile",
  );
  assert.equal(badgeName("Ring", "Problems solved", "400+", "400+"), "Ring: Problems solved, 400+");
  // printed words from elsewhere (an ordinal in the detail) are added as they are
  assert.equal(badgeName("Lab", "Physics Exhibition", "1st"), "Lab: Physics Exhibition, 1st");
  // and never twice
  assert.equal(badgeName("Lab", "Ranked 1st", "1st"), "Lab: Ranked 1st");
});
