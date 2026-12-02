import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { getProject, getProjects, getTopLevelProjects } from "./content.ts";
import { pipelineLayout } from "./pipeline.ts";
import { repoPage, repoSlugs, sideOf } from "./repo.ts";
import type { RepoPage } from "./repo.ts";
import { facts } from "../../content/facts.ts";
import { profile } from "../../content/site.ts";
import type { Project } from "../../content/schema.ts";

const page = (slug: string): RepoPage => {
  const p = repoPage(slug);
  assert.ok(p, slug);
  return p;
};
const tabIds = (slug: string) => page(slug).tabs.map((t) => t.id);

test("repo slugs are the top-level projects", () => {
  const top = getTopLevelProjects().map((p) => p.slug);
  assert.deepEqual(repoSlugs(), top);
  for (const slug of top) assert.equal(page(slug).project.slug, slug);
  // sub-projects are folders on their parent's page, never pages of their own
  assert.equal(repoPage("bim-phase-balancing"), undefined);
  assert.equal(repoPage("no-such-project"), undefined);
  assert.deepEqual(page("kisan-saathi").sheet, {
    title: "kisan-saathi",
    no: "2.1",
  });
});

test("tabs exist only for sections with content", () => {
  assert.deepEqual(tabIds("kisan-saathi"), [
    "readme",
    "how-it-works",
    "before-after",
    "ideas",
    "milestones",
  ]);
  assert.deepEqual(tabIds("bim-automation-suite"), [
    "readme",
    "tools",
    "before-after",
  ]);
  assert.deepEqual(tabIds("trumpyard"), ["readme", "before-after"]);
  assert.deepEqual(tabIds("knowai"), ["readme", "before-after", "milestones"]);
  const ks = page("kisan-saathi").tabs;
  assert.equal(ks.find((t) => t.id === "ideas")?.count, 4);
  assert.equal(ks.find((t) => t.id === "milestones")?.count, 1);
  for (const slug of repoSlugs()) {
    const p = page(slug);
    const ids = p.tabs.map((t) => t.id);
    assert.equal(ids[0], "readme", slug);
    assert.equal(
      ids.includes("how-it-works"),
      !!p.project.actions?.length,
      slug,
    );
    assert.equal(ids.includes("before-after"), !!p.project.diffs?.length, slug);
  }
});

test("capability-only pages carry folders and diagrams, never media, ideas or milestones", () => {
  const bim = page("bim-automation-suite");
  assert.equal(bim.banner, "internal");
  assert.deepEqual(
    bim.folders.map((f) => f.slug),
    [
      "bim-phase-balancing",
      "bim-tag-alignment",
      "bim-submittal-to-family",
      "bim-revit-claude-mcp",
    ],
  );
  assert.deepEqual(bim.project.media, []);
  for (const f of bim.folders) {
    assert.equal(f.confidentiality, "capability-only", f.slug);
    assert.deepEqual(f.media, [], f.slug);
    assert.ok(f.actions?.length, `${f.slug} has a diagram`);
  }
  assert.deepEqual(bim.primary, {
    label: "Public demo",
    href: "https://elecbim.vercel.app",
  });
  assert.equal(bim.source, undefined);

  // even with ideas, milestones or media in the data, a capability-only page shows none of them
  const base = getProject("bim-automation-suite")!;
  const loud = repoPage("bim-automation-suite", [
    {
      ...base,
      issues: [{ n: 1, title: "An idea", state: "open" }],
      releases: [{ tag: "v1", name: "A release", date: "2026-08", notes: [] }],
    },
    ...getProjects().filter((p) => p.slug !== base.slug),
  ]);
  assert.ok(loud);
  assert.deepEqual(
    loud.tabs.map((t) => t.id),
    ["readme", "tools", "before-after"],
  );
  // every other page has no folders
  for (const slug of repoSlugs())
    if (slug !== "bim-automation-suite")
      assert.deepEqual(page(slug).folders, [], slug);
});

test("banners and buttons follow the rules", () => {
  const ks = page("kisan-saathi");
  assert.equal(ks.banner, "archived");
  assert.deepEqual(ks.primary, { label: "Site archived" });
  // the Source button follows the GitHub switch (src/lib/github.ts)
  assert.equal(
    ks.source,
    profile.showGithub ? "https://github.com/mayank29deo/KisanSaathi" : undefined,
  );
  assert.equal(page("u-cut").source, "https://github.com/U-Cut/u-cut");
  assert.deepEqual(page("d-human").primary, {
    label: "Visit site",
    href: "https://d-human.fit",
  });
  assert.deepEqual(page("studio").primary, {
    label: "See it in the studio",
    href: "/creator",
  });
  assert.deepEqual(page("knowai").primary, {
    label: "See it in the studio",
    href: "/creator#knowai",
  });
  const trumpyard = page("trumpyard");
  assert.equal(trumpyard.banner, undefined);
  assert.equal(trumpyard.primary, undefined);
  assert.equal(trumpyard.source, undefined);
  assert.equal(page("u-cut").source, "https://github.com/U-Cut/u-cut");
  assert.equal(page("u-cut").banner, undefined);
  // private repos are never linked
  for (const slug of repoSlugs()) {
    const p = page(slug);
    const vis = p.project.repo.visibility;
    if (vis !== "public" && vis !== "public-archive")
      assert.equal(p.source, undefined, slug);
    if (vis !== "public-archive") assert.notEqual(p.banner, "archived", slug);
  }
});

test("side rows omit role outside employer and past roles, and topics fall back to repo topics", () => {
  const rows = (slug: string) => page(slug).side.rows.map((r) => r.label);
  assert.deepEqual(rows("kisan-saathi"), ["Status", "Period", "Tracks"]);
  assert.equal(page("kisan-saathi").side.rows[1].value, "Aug 2025 – Oct 2025");
  assert.deepEqual(rows("bim-automation-suite"), [
    "Status",
    "Period",
    "Role",
    "Tracks",
  ]);
  assert.equal(
    page("bim-automation-suite").side.rows[1].value,
    "Jul 2026 – present",
  );
  assert.deepEqual(rows("biryani-in-cage-web"), [
    "Status",
    "Period",
    "Built for",
    "Tracks",
  ]);
  // undated: no Period row
  assert.deepEqual(rows("studio"), ["Status", "Tracks"]);
  assert.deepEqual(
    page("d-human").side.topics,
    getProject("d-human")!.repo.topics,
  );
  assert.deepEqual(
    page("kisan-saathi").side.topics,
    getProject("kisan-saathi")!.stack,
  );
  assert.deepEqual(page("knowai").side.outcomes, ["knowai"]);
  // the Source and primary buttons' links are not repeated on the side
  assert.deepEqual(page("kisan-saathi").side.links, []);
  assert.deepEqual(page("bim-automation-suite").side.links, []);
  assert.deepEqual(page("d-human").side.links, []);

  const knowai = getProject("knowai")!;
  const withRole = (framing: Project["framing"]): Project => ({
    ...knowai,
    framing,
    role: "A role",
  });
  for (const f of [
    "creator",
    "side-project",
    "collab",
    "open-source",
    "personal",
    "past-venture",
  ] as const)
    assert.ok(!sideOf(withRole(f)).rows.some((r) => r.label === "Role"), f);
  for (const f of ["employer", "past-role"] as const)
    assert.ok(
      sideOf(withRole(f)).rows.some((r) => r.label === "Role"),
      f,
    );
});

test("every project workflow lays out", () => {
  for (const p of getProjects())
    for (const w of p.actions ?? []) {
      const layout = pipelineLayout(w.jobs);
      assert.equal(layout.nodes.length, w.jobs.length, `${p.slug} ${w.file}`);
    }
});

// Version and model names may carry digits; so may wording copied from a fact's own label ("8th semester"), but
// only whole words, with the word after it: "50 days" passes because a label says "in 50 days", while a bare "50" or
// "10 engineers" does not.
const VERSIONS = /EfficientNet-B3|Revit 2026|Nova-2|Gemini 2\.0 Flash/g;
const FACT_TAG = /<Fact\s+id="([^"]+)"\s*\/>/g;
const WORDS = /[\p{L}\p{N}_-]+/gu;
const words = (s: string) => s.match(WORDS) ?? [];
/** Each digit-bearing word with the word after it ("" at the end): "102 disease", "8th semester". */
const digitPairs = (s: string) =>
  words(s).flatMap((w, i, all) =>
    /\d/.test(w) ? [`${w} ${all[i + 1] ?? ""}`] : [],
  );
/** Every adjacent word pair in a label, and its last word alone. */
const labelPairs = (l: string) =>
  words(l).map((w, i, all) => `${w} ${all[i + 1] ?? ""}`);

test("digit words match a fact label only as whole words, with the word after", () => {
  const pairs = new Set(labelPairs("zorblax shipped in 50 days (x)"));
  const ok = (text: string) => digitPairs(text).every((p) => pairs.has(p));
  assert.ok(ok("in 50 days"));
  assert.ok(!ok("50 engineers"), "same digits, other context");
  assert.ok(!ok("5 days"), "a substring of 50");
  assert.ok(!ok("a 2-week rollout"));
  assert.ok(!ok("one of 3 drawings"));
  assert.ok(!ok("50"), "no word after");
});

test("every case study has at most one Mark and no digits outside Fact tags, version names and fact wording", () => {
  const dir = new URL("../../content/case-studies/", import.meta.url);
  const files = readdirSync(dir).filter((f) => f.endsWith(".mdx"));
  assert.deepEqual(files.sort(), [
    "bim-automation-suite.mdx",
    "growth-engines.mdx",
    "kisan-saathi.mdx",
    "knowai.mdx",
  ]);
  const known = new Set(
    Object.values(facts).flatMap((f) => labelPairs(f.label)),
  );
  for (const file of files) {
    const src = readFileSync(new URL(file, dir), "utf8");
    assert.ok(
      (src.match(/<Mark>/g) ?? []).length <= 1,
      `${file}: one Mark at most`,
    );
    for (const [, id] of src.matchAll(FACT_TAG))
      assert.ok(id in facts, `${file}: unknown fact ${id}`);
    const rest = src.replace(FACT_TAG, "").replace(VERSIONS, "");
    for (const pair of digitPairs(rest))
      assert.ok(
        known.has(pair),
        `${file}: "${pair.trim()}" is not wording from a fact label`,
      );
    // headings are ##, never #
    assert.doesNotMatch(src, /^# /m, file);
  }
  // the flag and the file agree
  for (const p of getProjects())
    assert.equal(p.readme === true, files.includes(`${p.slug}.mdx`), p.slug);
});

test("previous and next follow the order", () => {
  const top = getTopLevelProjects();
  const first = page(top[0].slug);
  assert.equal(first.prev, undefined);
  assert.deepEqual(first.next, { slug: top[1].slug, name: top[1].repo.name });
  const last = page(top[top.length - 1].slug);
  assert.equal(last.next, undefined);
  assert.deepEqual(page("bim-automation-suite").prev, {
    slug: "kisan-saathi",
    name: "kisan-saathi",
  });
  for (let i = 1; i < top.length; i++)
    assert.equal(page(top[i].slug).prev?.slug, top[i - 1].slug);
});
