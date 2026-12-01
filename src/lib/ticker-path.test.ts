import { test } from "node:test";
import assert from "node:assert/strict";
import {
  copiesNeeded,
  durationS,
  offsets,
  perimeterPath,
  TICKER_PX_PER_S,
} from "./ticker-path.ts";

test("perimeter of a 400×200 band inset 14 is 2·(372+172)", () => {
  const p = perimeterPath(400, 200, 14);
  assert.equal(p.length, 2 * (372 + 172));
  assert.ok(p.d.startsWith("M 14,14"));
});

test("copies cover the loop with one to spare", () => {
  assert.equal(copiesNeeded(1000, 400), 4);
  assert.equal(copiesNeeded(100, 400), 2);
  assert.equal(copiesNeeded(800, 400), 3);
  assert.equal(copiesNeeded(800, 0), 2);
});

test("offsets step back one run per copy", () => {
  assert.deepEqual(offsets(100, 3), [
    { from: 0, to: -100 },
    { from: 100, to: 0 },
    { from: 200, to: 100 },
  ]);
});

test("duration is run over speed", () => {
  assert.equal(durationS(TICKER_PX_PER_S * 10), 10);
});
