import { test } from "node:test";
import assert from "node:assert/strict";
import { knownPath, pagePaths } from "./routes.ts";
import { getTopLevelProjects } from "./content.ts";
import { copy } from "../../content/site.ts";
import { now } from "../../content/now.ts";
import { pages } from "../../content/pages.ts";
import { experience } from "../../content/experience.ts";

const slugs = () => getTopLevelProjects().map((p) => p.slug);

test("knownPath accepts pages, top-level work slugs and fragments, and nothing else", () => {
  for (const ok of [
    "/",
    "/creator#knowai",
    "/about#achievements",
    "/#readme",
    "/work",
    "/resume",
    "/contact",
  ])
    assert.ok(knownPath(ok, ["a"]), ok);
  for (const path of pagePaths()) assert.ok(knownPath(path, []), path);
  assert.ok(knownPath("/work/a", ["a"]));
  assert.ok(knownPath("/work/a#readme", ["a"]));
  for (const bad of [
    "/work/b",
    "/work/a/issues",
    "/work/a/",
    "/work/",
    "/about/",
    // absolute URLs (approved ones, so the repo-wide link scan stays clean) and a protocol-relative one
    "https://d-human.fit",
    "https://github.com/mayank29deo",
    "//d-human.fit",
    "/works",
    "work",
    "/about?x=1",
    "/about#",
    "",
  ])
    assert.equal(knownPath(bad, ["a"]), false, bad);
  assert.equal(knownPath("/work/a", []), false);
});

test("every internal link in content goes to a page that exists", () => {
  const hrefs = [
    ...copy.start.links.map((l) => l.href),
    ...copy.numbers.map((r) => r.href),
    ...copy.reels.map((r) => r.href),
  ];
  assert.ok(hrefs.length > 0);
  for (const href of hrefs) assert.ok(knownPath(href, slugs()), href);
});

test("project references resolve to top-level projects", () => {
  const top = new Set(slugs());
  const refs = [
    ...now.items.flatMap((i) =>
      i.project ? [[`now: ${i.title}`, i.project]] : [],
    ),
    ...pages.about.chapters.flatMap((c) =>
      c.ref ? [[`chapter: ${c.id}`, c.ref]] : [],
    ),
    ...experience.flatMap((e) =>
      e.project ? [[`experience: ${e.id}`, e.project]] : [],
    ),
  ];
  assert.ok(refs.length > 0);
  for (const [where, slug] of refs)
    assert.ok(top.has(slug), `${where} -> ${slug}`);
});
