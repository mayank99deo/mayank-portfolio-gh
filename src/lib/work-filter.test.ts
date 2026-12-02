import { test } from "node:test";
import assert from "node:assert/strict";
import {
  FILTER_TRACKS,
  TYPES,
  filterSearch,
  matches,
  parseFilter,
  typeOf,
} from "./work-filter.ts";
import { projects } from "../../content/projects.ts";
import type { Framing } from "../../content/schema.ts";

test("framings map to five plain types and none says venture", () => {
  const framings = new Set<Framing>(projects.map((p) => p.framing));
  for (const f of framings) assert.ok(typeOf(f));
  assert.equal(TYPES.length, 5);
  for (const t of TYPES) assert.doesNotMatch(t.label, /venture|employer/i);
  assert.equal(typeOf("past-venture"), "own");
  assert.equal(typeOf("past-role"), "work");
  assert.equal(typeOf("collab"), "built-for");
  assert.equal(FILTER_TRACKS.length, 4);
});

test("parseFilter keeps known values and drops junk", () => {
  assert.deepEqual(parseFilter("?track=automate&type=own"), {
    track: "automate",
    type: "own",
  });
  assert.deepEqual(parseFilter("?track=zzz&type="), {});
  assert.deepEqual(parseFilter("?x=1&type=work"), { type: "work" });
  assert.deepEqual(parseFilter("?track=Build"), {});
  assert.deepEqual(parseFilter(""), {});
});

test("filterSearch drops All and empties", () => {
  assert.equal(filterSearch({}), "");
  assert.equal(filterSearch({ track: "build" }), "?track=build");
  assert.equal(filterSearch({ type: "creator" }), "?type=creator");
  assert.equal(
    filterSearch({ track: "build", type: "creator" }),
    "?track=build&type=creator",
  );
});

test("matches needs the track and the type when both are set", () => {
  const item = { tracks: ["build", "create"], group: "creator" };
  assert.ok(matches(item, {}));
  assert.ok(matches(item, { track: "build" }));
  assert.ok(!matches(item, { track: "automate" }));
  assert.ok(matches(item, { track: "create", type: "creator" }));
  assert.ok(!matches(item, { track: "create", type: "own" }));
});
