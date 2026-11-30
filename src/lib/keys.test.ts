import { test } from "node:test";
import assert from "node:assert/strict";
import { EVENTS, STORE, STORE_AREA } from "./keys.ts";

test("storage keys and event names are the agreed strings", () => {
  assert.deepEqual(STORE, {
    banner: "banner",
    keys: "keys",
    quip: "quip",
    draft: "contact:draft",
    ticket: "ticket",
    ticketOff: "ticket:off",
    recent: "palette:recent",
  });
  assert.deepEqual(EVENTS, {
    track: "site:track",
    notes: "site:notes",
    palette: "site:palette",
    ticket: "site:ticket",
  });
});

test("every storage key names its area, and the area matches its lifetime", () => {
  assert.deepEqual(Object.keys(STORE_AREA).sort(), Object.keys(STORE).sort());
  // Choices that outlive the tab stay in localStorage; per-visit state stays in sessionStorage.
  for (const k of ["banner", "keys", "recent"] as const)
    assert.equal(STORE_AREA[k], "local", k);
  for (const k of ["quip", "draft", "ticket", "ticketOff"] as const)
    assert.equal(STORE_AREA[k], "session", k);
});

test("storage keys and event names are unique", () => {
  const keys = Object.values(STORE);
  const events = Object.values(EVENTS);
  assert.equal(new Set(keys).size, keys.length);
  assert.equal(new Set(events).size, events.length);
});
