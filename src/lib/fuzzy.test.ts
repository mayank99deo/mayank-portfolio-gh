import { test } from "node:test";
import assert from "node:assert/strict";
import { closestRoute, echoablePath, editDistance } from "./fuzzy.ts";
import { pagePaths } from "./routes.ts";
import { getTopLevelProjects } from "./content.ts";

// The same list the 404 page passes to its hint: page routes plus one per top-level project.
const ROUTES = [
  ...pagePaths(),
  ...getTopLevelProjects().map((p) => `/work/${p.slug}`),
];

test("closestRoute suggests near misses only", () => {
  assert.equal(closestRoute("/wrok", ROUTES), "/work");
  assert.equal(closestRoute("/kisan", ROUTES), "/work/kisan-saathi");
  assert.equal(closestRoute("/zzzzzz", ROUTES), undefined);
});

test("closestRoute compares the last segment too", () => {
  assert.equal(closestRoute("/knowia", ROUTES), "/work/knowai");
  assert.equal(closestRoute("/work/knowia", ROUTES), "/work/knowai");
  assert.equal(closestRoute("/projects/knowai", ROUTES), "/work/knowai");
  assert.equal(closestRoute("/about/", ROUTES), "/about");
  assert.equal(closestRoute("/Contact", ROUTES), "/contact");
  assert.equal(closestRoute("/creater", ROUTES), "/creator");
});

test("closestRoute prefers a unique completion to a typo, and a typo to a shared start", () => {
  // "know" is one edit from "now", but it is how "knowai" starts.
  assert.equal(closestRoute("/know", ROUTES), "/work/knowai");
  // "wor" starts every /work route, so the nearest route decides.
  assert.equal(closestRoute("/wor", ROUTES), "/work");
});

test("closestRoute ignores the query, the hash and encoding", () => {
  assert.equal(closestRoute("/wrok?x=1#top", ROUTES), "/work");
  assert.equal(closestRoute("/w%72ok", ROUTES), "/work");
  assert.equal(closestRoute("/%E0%A4%A", ROUTES), undefined);
});

test("closestRoute stays quiet on short, ambiguous or empty input", () => {
  assert.equal(closestRoute("/", ROUTES), undefined);
  assert.equal(closestRoute("", ROUTES), undefined);
  // two letters are too few to guess from, by distance or by prefix
  assert.equal(closestRoute("/wo", ["/work", "/workshop"]), undefined);
  assert.equal(closestRoute("/ab", ROUTES), undefined);
  // a prefix shared by two routes: no guess
  assert.equal(
    closestRoute("/work/k", ["/work/knowai", "/work/kisan"]),
    undefined,
  );
  // equally near two routes: no guess
  assert.equal(closestRoute("/cat", ["/bat", "/hat"]), undefined);
  assert.equal(closestRoute("/wrok", []), undefined);
});

test("editDistance counts single-character edits", () => {
  assert.equal(editDistance("work", "work"), 0);
  assert.equal(editDistance("wrok", "work"), 2);
  assert.equal(editDistance("now", "know"), 1);
  assert.equal(editDistance("", "abc"), 3);
});

test("the 404 echoes only plain route-like paths, never encoded words", () => {
  assert.equal(echoablePath("/no-such-page"), "/no-such-page");
  assert.equal(echoablePath("/work/kisan-saathi"), "/work/kisan-saathi");
  assert.equal(echoablePath("/say%20anything%20here"), null);
  assert.equal(echoablePath("/Say-Hi"), null);
  assert.equal(echoablePath("/" + "a".repeat(41)), null);
  assert.equal(echoablePath("/"), null);
});
