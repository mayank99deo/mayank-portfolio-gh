import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DWELL_MS,
  EMPTY,
  STOPS,
  due,
  isComplete,
  loadPunched,
  mostlyVisible,
  onVisibility,
  parsePunched,
  savePunched,
} from "./ticket.ts";

test("a stop is punched only after 1.5 s mostly visible", () => {
  const s = onVisibility(EMPTY, "pinned", true, 0);
  assert.deepEqual(due(s, DWELL_MS - 1).punched, []);
  const r = due(s, DWELL_MS);
  assert.deepEqual(r.punched, ["pinned"]);
  assert.deepEqual(r.state.punched, ["pinned"]);
  assert.equal(r.state.since.pinned, undefined);
});

test("leaving early resets the timer", () => {
  let s = onVisibility(EMPTY, "reels", true, 0);
  s = onVisibility(s, "reels", false, 1000);
  s = onVisibility(s, "reels", true, 2000);
  assert.deepEqual(due(s, 3000).punched, []);
  assert.deepEqual(due(s, 3500).punched, ["reels"]);
});

test("tall sections count when they fill most of the viewport", () => {
  assert.equal(mostlyVisible(0.3, 600, 844), true);
  assert.equal(mostlyVisible(0.3, 400, 844), false);
  assert.equal(mostlyVisible(0.6, 10, 844), true);
  assert.equal(mostlyVisible(0.9, 0, 0), true);
  assert.equal(mostlyVisible(0.1, 5, 0), false);
});

test("punches are idempotent and kept in stop order", () => {
  let s = onVisibility(EMPTY, "graph", true, 0);
  s = onVisibility(s, "readme", true, 0);
  const r = due(s, 2000);
  assert.deepEqual(r.state.punched, ["readme", "graph"]);
  assert.deepEqual(r.punched, ["readme", "graph"]);
  // seen again: nothing new, no timer restarts
  const again = onVisibility(r.state, "readme", true, 3000);
  assert.deepEqual(again, r.state);
  assert.deepEqual(due(again, 9000).punched, []);
});

test("junk in storage reads as nothing punched", () => {
  assert.deepEqual(parsePunched("{"), []);
  assert.deepEqual(parsePunched("[1,2]"), []);
  assert.deepEqual(parsePunched(null), []);
  assert.deepEqual(parsePunched('"pinned"'), []);
  assert.deepEqual(parsePunched('["zzz","pinned"]'), ["pinned"]);
  assert.deepEqual(parsePunched('["graph","readme","readme"]'), ["readme", "graph"]);
});

test("all seven complete the ticket", () => {
  assert.equal(STOPS.length, 7);
  assert.equal(isComplete([...STOPS]), true);
  assert.equal(isComplete(STOPS.slice(1)), false);
  assert.equal(isComplete([]), false);
});

test("ticket state survives storage that throws", () => {
  const boom = () => {
    throw new Error("blocked");
  };
  assert.deepEqual(loadPunched(boom), []);
  assert.doesNotThrow(() => savePunched(boom, ["readme"]));
  const mem = new Map<string, string>();
  const fake = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => void mem.set(k, v),
  } as unknown as Storage;
  savePunched(() => fake, ["pinned", "readme"]);
  assert.deepEqual(loadPunched(() => fake), ["readme", "pinned"]);
});
