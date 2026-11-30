import { test } from "node:test";
import assert from "node:assert/strict";
import {
  announcement,
  closeLatest,
  readLabel,
  setOn,
  toggleNote,
} from "./tour-state.ts";
import type { TourState } from "./tour-state.ts";

const OFF: TourState = { on: false, open: [], read: [] };
const on = () => setOn(OFF, true);

test("esc closes the most recent note first", () => {
  let s = toggleNote(toggleNote(toggleNote(on(), 1), 3), 2);
  assert.deepEqual(s.open, [1, 3, 2]);
  const closed: (number | undefined)[] = [];
  for (let i = 0; i < 4; i++) {
    const r = closeLatest(s);
    closed.push(r.closed);
    s = r.state;
  }
  // most recently opened first, not page order; nothing left to close at the end
  assert.deepEqual(closed, [2, 3, 1, undefined]);
  assert.deepEqual(s.open, []);
  assert.equal(s.on, true, "closing notes leaves the tour on");
});

test("reopening a note makes it the most recent", () => {
  let s = toggleNote(toggleNote(on(), 1), 2);
  s = toggleNote(s, 1); // closes 1
  assert.deepEqual(s.open, [2]);
  s = toggleNote(s, 1); // opens it again, on top
  assert.deepEqual(s.open, [2, 1]);
  assert.equal(closeLatest(s).closed, 1);
});

test("turning notes off closes every note", () => {
  const s = setOn(toggleNote(toggleNote(on(), 1), 4), false);
  assert.equal(s.on, false);
  assert.deepEqual(s.open, []);
  assert.deepEqual(s.read, [1, 4], "what was read stays read");
  // and on again opens nothing by itself
  assert.deepEqual(setOn(s, true).open, []);
});

test("read count counts distinct notes", () => {
  assert.equal(readLabel(OFF, 4), "0 of 4 read");
  let s = toggleNote(on(), 1);
  assert.equal(readLabel(s, 4), "1 of 4 read");
  s = toggleNote(toggleNote(s, 1), 1); // closed and opened again
  s = setOn(setOn(s, false), true);
  s = toggleNote(s, 1);
  assert.equal(readLabel(s, 4), "1 of 4 read");
  s = toggleNote(s, 3);
  assert.equal(readLabel(s, 4), "2 of 4 read");
});

test("the state functions never change the state they are given", () => {
  const s = toggleNote(on(), 2);
  const copy = structuredClone(s);
  toggleNote(s, 3);
  toggleNote(s, 2);
  closeLatest(s);
  setOn(s, false);
  assert.deepEqual(s, copy);
});

test("opening a note announces its words and the count; a closed note says nothing", () => {
  const s = toggleNote(toggleNote(on(), 3), 2);
  assert.equal(
    announcement(s, 2, "Words on the slip.", 4),
    "Words on the slip. 2 of 4 read.",
  );
  assert.equal(announcement(s, 1, "Never opened.", 4), "");
  assert.equal(announcement(toggleNote(s, 2), 2, "Closed again.", 4), "");
  assert.equal(announcement(setOn(s, false), 3, "Notes off.", 4), "");
});
