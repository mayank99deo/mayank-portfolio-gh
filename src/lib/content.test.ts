import { test } from "node:test";
import assert from "node:assert/strict";
import {
  getFeatured,
  getProject,
  getProjects,
  getTopLevelProjects,
  renderableLinks,
  workCount,
  getFact,
} from "./content.ts";
import { facts } from "../../content/facts.ts";
import type { Link } from "../../content/schema.ts";
import { getStatus } from "./content.ts";
import { profile, copy } from "../../content/site.ts";
import { experience, education } from "../../content/experience.ts";
import { achievements } from "../../content/achievements.ts";
import { channels, reels } from "../../content/creator.ts";
import { now } from "../../content/now.ts";
import { timeline } from "../../content/timeline.ts";
import { tour } from "../../content/tour.ts";

test("six featured projects in order", () =>
  assert.deepEqual(
    getFeatured().map((p) => p.slug),
    [
      "kisan-saathi",
      "bim-automation-suite",
      "knowai",
      "studio",
      "d-human",
      "u-cut",
    ],
  ));

test("slugs are unique", () => {
  const slugs = getProjects().map((p) => p.slug);
  assert.equal(new Set(slugs).size, slugs.length);
});

test("every fact reference resolves", () => {
  const ids = new Set(Object.keys(facts));
  for (const p of getProjects()) {
    for (const o of p.outcomes)
      assert.ok(ids.has(o.fact), `${p.slug} outcome ${o.fact}`);
    if (p.chip) assert.ok(ids.has(p.chip), `${p.slug} chip ${p.chip}`);
    for (const d of p.diffs ?? [])
      for (const f of d.facts ?? [])
        assert.ok(ids.has(f), `${p.slug} diff fact ${f}`);
  }
  assert.equal(getFact("ks-users").value, "800+");
});

test("work count counts top-level projects", () =>
  assert.equal(workCount(), getProjects().filter((p) => !p.parent).length));

test("top-level projects exclude sub-cards", () => {
  assert.ok(getTopLevelProjects().length > 0);
  assert.ok(getTopLevelProjects().every((p) => !p.parent));
});

test("getProject finds by slug", () => {
  assert.equal(getProject("knowai")?.title, "KnowAi");
  assert.equal(getProject("zorblax"), undefined);
});

test("confirm links are dropped in production", () => {
  const links: Link[] = [
    { label: "Safe", href: "https://example.com/a" },
    { label: "Pending", href: "https://example.com/b", confirm: true },
  ];
  assert.deepEqual(
    renderableLinks(links, "production").map((l) => l.label),
    ["Safe"],
  );
  assert.equal(renderableLinks(links, "preview").length, 2);
  assert.equal(renderableLinks(links, "development").length, 2);
});

test("sub-cards point at an existing parent", () => {
  const all = getProjects();
  const slugs = new Set(all.map((p) => p.slug));
  const subs = all.filter((p) => p.parent);
  for (const s of subs) {
    assert.ok(slugs.has(s.parent!), `${s.slug} parent`);
    assert.ok(
      !all.find((p) => p.slug === s.parent)?.parent,
      `${s.slug} parent is top-level`,
    );
  }
});

test("capability-only projects carry no media, issues, commits or releases", () => {
  const caps = getProjects().filter(
    (p) => p.confidentiality === "capability-only",
  );
  assert.ok(caps.length >= 5);
  for (const p of caps) {
    assert.deepEqual(
      p.media.filter((m) => !m.public),
      [],
      p.slug,
    );
    assert.ok(!p.issues?.length, `${p.slug} issues`);
    assert.ok(!p.commits?.length, `${p.slug} commits`);
    assert.ok(!p.releases?.length, `${p.slug} releases`);
  }
});

test("every project has one qualitative diff without digits", () => {
  for (const p of getProjects()) {
    assert.equal(p.diffs?.length, 1, p.slug);
    for (const line of [...p.diffs![0].before, ...p.diffs![0].after])
      assert.ok(!/(^|[^A-Za-z])\d/.test(line), `${p.slug}: ${line}`);
  }
});

test("cgpa is displayable", () => {
  assert.equal("confirm" in facts.cgpa, false);
  assert.equal(facts.cgpa.value, "7.12");
});

test("no real project link is flagged confirm", () => {
  for (const p of getProjects())
    for (const l of [
      ...p.links,
      ...(p.deployments?.flatMap((d) => (d.link ? [d.link] : [])) ?? []),
    ])
      assert.ok(!l.confirm, `${p.slug}: ${l.label}`);
});

test("status pill is the first in-progress item on the now board", () =>
  assert.equal(
    getStatus(),
    now.items.find((i) => i.column === "in-progress"),
  ));

test("Pinnacle is employer-framed at capability level, with the stated title", () => {
  const pinnacle = experience.find((e) => e.org === "Pinnacle Infotech");
  assert.equal(pinnacle?.framing, "employer");
  assert.equal(pinnacle?.confidentiality, "capability-only");
  assert.equal(pinnacle?.role, "Executive Engineer, Product & R&D (BIM)");
  const suite = getProject("bim-automation-suite");
  assert.equal(suite?.framing, "employer");
  assert.equal(suite?.confidentiality, "capability-only");
  assert.equal(
    suite?.role,
    "Executive Engineer, Product & R&D (BIM) at Pinnacle Infotech",
  );
});

test("Kisan Saathi is a dated project with its launch release and outcomes", () => {
  const p = getProject("kisan-saathi");
  assert.deepEqual(p?.dates, { start: "2025-08", end: "2025-10" });
  assert.equal(p?.period, "Aug 2025 – Oct 2025");
  assert.deepEqual(
    p?.releases?.map((r) => [r.tag, r.name, r.date]),
    [["v1.0", "Public launch event", "2026-05-22"]],
  );
  assert.ok(p?.outcomes.some((o) => o.fact === "bit-top"));
  assert.ok(
    timeline.some((t) => t.ref === "kisan-saathi" && t.start === "2026-05-22"),
  );
});

test("location and hometown are exact, and the hero keeps the hometown line", () => {
  assert.equal(profile.location, "Bangalore, India");
  assert.equal(profile.hometown, "Deoghar, Jharkhand");
  assert.ok(copy.heroB.body.endsWith("From Deoghar, Jharkhand."));
});

test("the published phone is the approved number", () =>
  assert.deepEqual(profile.phone, {
    display: "+91 70043 69269",
    tel: "tel:+917004369269",
  }));

test("D-Human reads as a side project in its own words", () => {
  const p = getProject("d-human");
  assert.equal(p?.framing, "side-project");
  assert.ok(
    p?.oneLiner.startsWith("A health web app I'm building on the side: "),
  );
  assert.ok(JSON.stringify(p).includes("building on the side"));
});

test("repo visibility matches the links: public repos are linked, private or missing ones never are", () => {
  for (const p of getProjects()) {
    const links = [
      ...p.links,
      ...(p.releases ?? []).flatMap((r) => r.links ?? []),
      ...(p.deployments ?? []).flatMap((d) => (d.link ? [d.link] : [])),
    ];
    const linksRepo = links.some((l) => l.kind === "repo");
    const v = p.repo.visibility;
    if (v === "public" || v === "public-archive")
      assert.ok(linksRepo, `${p.slug} is ${v} but links no repo`);
    if (v === "private" || v === "none")
      assert.ok(!linksRepo, `${p.slug} is ${v} but links a repo`);
  }
  assert.equal(getProject("d-human")?.repo.visibility, "private");
  assert.equal(getProject("kisan-saathi")?.repo.visibility, "public-archive");
  assert.equal(getProject("u-cut")?.repo.visibility, "public");
  assert.equal(getProject("bim-automation-suite")?.repo.visibility, "internal");
});

test("no past role reaches July 2026", () => {
  // A bare year counts as its December, so "2026" fails here.
  const month = (w: string) => (w.length === 4 ? `${w}-12` : w.slice(0, 7));
  for (const e of experience.filter(
    (x) => x.framing === "past-role" || x.framing === "past-venture",
  ))
    assert.ok(
      typeof e.dates.end === "string" &&
        e.dates.end !== "present" &&
        month(e.dates.end) < "2026-07",
      `${e.org} ends ${e.dates.end}`,
    );
});

test("experience bullets carry no digits and outcomes resolve", () => {
  const ids = new Set(Object.keys(facts));
  for (const e of experience) {
    for (const b of e.bullets) assert.ok(!/\d/.test(b), `${e.org}: ${b}`);
    for (const o of e.outcomes ?? [])
      assert.ok(ids.has(o.fact), `${e.org} ${o.fact}`);
  }
  assert.equal(education[0]?.score, "cgpa");
});

test("achievements are six with the approved badge names", () => {
  assert.deepEqual(
    achievements.map((a) => a.badge),
    [
      "High Yield",
      "Officially Impressed",
      "Ticket to Mesra",
      "Big-O Energy",
      "Bend It Like a Bot",
      "Liftoff",
    ],
  );
});

test("channel blurbs are exact", () => {
  assert.deepEqual(
    channels.map((c) => c.blurb),
    [
      "Hinglish reels that walk people in tier-2 and tier-3 India through building websites, apps and automations with AI, step by step.",
      "Hinglish stock-market infotainment that explains market moves, candles and strategies in plain language, and never gives buy or sell calls.",
      "Nostalgic moments, historic goals and how football games are made.",
      "Short daily explainer reels for car enthusiasts, in a paper-cut visual style.",
      "A sticker-style avatar I drew myself, who appears in my reels.",
    ],
  );
});

test("channels carry no links", () => {
  assert.deepEqual(
    channels.map((c) => c.slug),
    ["knowai", "trading-kar", "football", "car-page", "digital-mayank"],
  );
  for (const c of channels) {
    assert.equal(c.link, undefined, c.slug);
    assert.equal(c.platform, undefined, c.slug);
  }
  const slugs = new Set(channels.map((c) => c.slug));
  for (const r of reels) assert.ok(slugs.has(r.channel), r.id);
});

test("now board, timeline and tour are well formed", () => {
  assert.match(now.updated, /^\d{4}-\d{2}-\d{2}$/);
  const slugs = new Set(getProjects().map((p) => p.slug));
  for (const i of now.items)
    if (i.project) assert.ok(slugs.has(i.project), i.title);
  for (const t of timeline) if (t.ref) assert.ok(slugs.has(t.ref), t.id);
  for (const n of tour)
    assert.ok(n.page && n.anchorId && n.body, `${n.page}#${n.anchorId}`);
  assert.ok(copy.heroA.body.startsWith(profile.headline));
});
