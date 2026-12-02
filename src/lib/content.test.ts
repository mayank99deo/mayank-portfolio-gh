import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, statSync } from "node:fs";
import {
  getFeatured,
  getProject,
  getProjects,
  getTopLevelProjects,
  renderableLinks,
  workCount,
  getFact,
  currentRole,
  nextStation,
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
import { pages } from "../../content/pages.ts";
import { skills } from "../../content/skills.ts";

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
    { label: "Safe", href: "https://d-human.fit" },
    { label: "Pending", href: "https://elecbim.vercel.app", confirm: true },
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
  assert.equal(copy.heroB.from, "From Deoghar, Jharkhand.");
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

test("achievements are eight with the approved badge names", () => {
  assert.deepEqual(
    achievements.map((a) => a.badge),
    [
      "High Yield",
      "Officially Impressed",
      "Ticket to Mesra",
      "Big-O Energy",
      "Bend It Like a Bot",
      "Liftoff",
      "Child Scientist",
      "Top of the Lab",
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

test("status pill reads the Pinnacle role", () =>
  assert.deepEqual(profile.status, {
    label: "Product Engineer · R&D (BIM)",
    org: "Pinnacle Infotech",
  }));

test("avatar has the three sizes", () =>
  assert.deepEqual(
    [profile.avatar.src, profile.avatar.small, profile.avatar.face],
    ["/avatar-600.webp", "/avatar-300.webp", "/face-64.webp"],
  ));

test("README keeps the headline marks, the new lead, the hometown line and five one-liners", () => {
  const h = copy.heroB;
  assert.equal(copy.heroA.body, profile.bio);
  assert.equal(h.title, "I turn “this needs a team” into “this needs a script.”");
  assert.equal(h.title.split(h.strike).length, 2);
  assert.equal(h.title.split(h.highlight).length, 2);
  assert.equal(h.strike, "a team");
  assert.equal(h.highlight, "a script.");
  assert.ok(h.body.startsWith("Product engineer at Pinnacle Infotech"));
  assert.ok(!h.body.includes("by day"));
  assert.equal(h.from, "From Deoghar, Jharkhand.");
  assert.deepEqual(h.quips, [
    "If it happens twice, it's a script. Three times, it's a product.",
    "Ships > slides.",
    "Favourite metric: hours handed back.",
    "I read the complaints before the roadmap.",
    "Talks to engineers in Revit and to users in Hinglish.",
  ]);
  assert.deepEqual(copy.heroC.labels, ["Build", "Automate", "Create"]);
  assert.equal("tagline" in copy.heroA, false);
  assert.equal("contactCta" in copy, false);
});

test("start links point at the three pages", () => {
  assert.deepEqual(
    copy.start.links.map((l) => l.href),
    ["/work/kisan-saathi", "/work/bim-automation-suite", "/resume"],
  );
});

test("numbers lead with Vedantu and leave out the model accuracy", () =>
  assert.deepEqual(
    copy.numbers.map((r) => r.fact),
    ["ved-referral", "ved-nudge", "ved-users", "ks-users", "pin-hours", "bic-rev", "knowai"],
  ));

test("every big number is the fact value when omitted, a prefix of it when set", () => {
  for (const r of copy.numbers) {
    const v = facts[r.fact].value;
    if (r.big === undefined) continue;
    assert.notEqual(r.big, v, `${r.fact}: omit big when it equals the value`);
    assert.ok(v.startsWith(r.big), `${r.fact}: ${r.big} vs ${v}`);
  }
  assert.equal(copy.numbers.filter((r) => r.big !== undefined).length, 1);
  assert.equal(copy.numbers.find((r) => r.fact === "pin-hours")?.big, "40–50");
  assert.equal(copy.numbers.filter((r) => r.quiet).map((r) => r.fact).join(), "knowai");
  assert.equal(copy.numbers[0].link, "Growth engines");
  assert.equal(copy.numbers[0].href, "/work/growth-engines");
});

test("school-era text says what happened and never claims a win", () => {
  const ids = ["ncsc-district", "ncsc-state", "ncsc-national", "physics-exhibition"];
  const items = ids.map((id) => timeline.find((t) => t.id === id));
  for (const [i, t] of items.entries()) {
    assert.ok(t, ids[i]);
    assert.equal(t.framing, "education");
  }
  const text = [
    ...items.map((t) => t!.title),
    ...achievements.filter((a) => a.id === "ncsc-2015" || a.id === "physics-exhibition").flatMap((a) => [a.title, a.detail, a.badge]),
  ];
  for (const t of text) assert.ok(!/\b(won|win|winner|champion)\b/i.test(t), t);
  const ncsc = achievements.find((a) => a.id === "ncsc-2015");
  assert.ok(ncsc?.detail.includes("national round"));
  assert.equal(ncsc?.when, "2015-12");
  assert.equal(timeline.find((t) => t.id === "physics-exhibition")?.period, "2016–17");
  assert.deepEqual(
    [timeline.find((t) => t.id === "ncsc-state")?.start, timeline.find((t) => t.id === "ncsc-state")?.end],
    ["2015-11-30", "2015-12-01"],
  );
});

test("trumpyard is archived with no link and the Diwali analysis is gone", () => {
  const t = getProject("trumpyard");
  assert.equal(t?.status, "archived");
  assert.deepEqual(t?.links, []);
  assert.equal(t?.deployments, undefined);
  assert.equal(getProject("diwali-sales-analysis"), undefined);
});

test("experience entries have tracks and a feed line, and linked projects exist", () => {
  const slugs = new Set(getProjects().map((p) => p.slug));
  const ids = experience.map((e) => e.id);
  assert.deepEqual(ids, ["pinnacle", "vedantu", "riverline", "sail", "biryani-in-cage"]);
  for (const e of experience) {
    assert.ok(e.tracks.length > 0, e.id);
    assert.ok(e.feed.start, e.id);
    if (e.project) assert.ok(slugs.has(e.project), e.id);
  }
  assert.equal(experience.find((e) => e.id === "biryani-in-cage")?.feed.end, "Wrapped up as Operations Lead at Biryani In Cage");
  assert.equal(experience.find((e) => e.id === "sail")?.short, "SAIL");
});

test("ticker sources exist for Pinnacle, Vedantu, SAIL, Biryani In Cage and Kisan Saathi", () => {
  const byId = (id: string) => experience.find((e) => e.id === id)?.ticker;
  assert.equal(byId("pinnacle"), "Revit + Claude automation · 40–50 man-hours/week");
  assert.equal(byId("vedantu"), "WhatsApp nudge engine, 20,000+ on-ground users · ₹1 Crore+ in a single month");
  assert.equal(byId("sail"), "distribution dashboards · +2–3% efficiency");
  assert.equal(byId("biryani-in-cage"), "₹8L → ₹22L in 2 years");
  assert.equal(byId("riverline"), undefined);
  assert.deepEqual(getProject("kisan-saathi")?.ticker, {
    role: "built end to end",
    text: "800+ users · demoed to senior IAS officers",
  });
});

test("featured cards have short lines, and D-Human's says it is on the side", () => {
  for (const p of getFeatured()) {
    const line = p.summary ?? p.oneLiner;
    assert.ok(line.length <= 120, `${p.slug}: ${line.length}`);
  }
  assert.ok(getProject("d-human")?.summary?.includes("on the side"));
  assert.equal(getProject("knowai")?.feed, undefined);
  for (const s of ["growth-engines", "bim-automation-suite", "dd-robocon-2024"])
    assert.equal(getProject(s)?.feed, undefined, s);
  for (const s of ["kisan-saathi", "d-human", "u-cut", "stockd", "trumpyard", "water-level-monitor", "biryani-in-cage-web", "kailash-bhojnalaya"])
    assert.ok(getProject(s)?.feed?.start, s);
});

test("pin-hours and knowai have chip labels", () => {
  assert.equal(facts["pin-hours"].short, "saved");
  assert.equal(facts.knowai.short, "views in 5 days");
});

test("timeline items carry the new titles, notes and feed lines", () => {
  const t = (id: string) => timeline.find((x) => x.id === id);
  assert.equal(t("ks-launch")?.note, "Kisan Saathi launch");
  assert.equal(t("knowai-launch")?.note, "KnowAi goes live");
  assert.equal(t("knowai-launch")?.title, "Launched KnowAi: Hinglish reels on building with AI");
  assert.equal(t("jee-2022")?.title, "Joined BIT Mesra after JEE 2022 (96th percentile, state scholarship)");
  assert.equal(t("robocon-2024")?.title, "Co-led BIT Mesra's DD Robocon 2024 football-shooting mechanism");
  assert.deepEqual(t("bit-mesra")?.feed, { end: "Finished B.Tech in Electrical & Electronics Engineering at BIT Mesra" });
});

test("the tour has four Home notes on the four anchors", () => {
  assert.deepEqual(
    tour.map((n) => n.anchorId),
    ["readme", "pinned", "graph", "feed"],
  );
  assert.ok(tour.every((n) => n.page === "/" && n.about && n.body));
  assert.deepEqual(
    tour.map((n) => n.about),
    ["this README", "Pinned", "the graph", "Month by month"],
  );
});

test("up-line stations match the hometown and location", () => {
  assert.equal(copy.upline.length, 3);
  assert.equal(copy.upline[0].place, profile.hometown);
  assert.equal(copy.upline[2].place, profile.location);
  assert.deepEqual(copy.upline.map((s) => s.en), ["Deoghar", "Mesra", "Bangalore"]);
  // English only (Mayank, 2026-12-01): no Devanagari on the boards or anywhere in a station.
  assert.doesNotMatch(JSON.stringify(copy.upline), /[\u0900-\u097F]/);
});

test("reel cards name real channels and emphasise exactly one word", () => {
  const slugs = new Set(channels.map((c) => c.slug));
  assert.deepEqual(copy.reels.map((r) => r.channel), ["knowai", "trading-kar", "football", "digital-mayank"]);
  for (const r of copy.reels) {
    assert.ok(slugs.has(r.channel), r.channel);
    assert.equal(r.href, `/creator#${r.channel}`);
    const marked = r.caption.match(/\*[^*\s]+\*/g) ?? [];
    assert.equal(marked.length, 1, r.caption);
    assert.equal(r.caption.split("*").length, 3, r.caption);
  }
});

test("composer and sign-off copy", () => {
  assert.equal(copy.composer.button, "Next: your email");
  assert.equal(copy.signoff.word, "Mayank");
  assert.equal(copy.banner.yes, "Show me around");
  assert.equal(copy.banner.no, "I'll explore");
});

test("currentRole and nextStation read content", () => {
  assert.equal(currentRole(), "Executive Engineer, Product & R&D (BIM) at Pinnacle Infotech");
  assert.equal(nextStation()?.title, "Groww autotrader");
});

test("avatar files exist and stay small", () => {
  // Byte limits per file: the 600 px avatar, the 300 px copy and the 64 px face crop.
  const limits = { src: 60, small: 20, face: 6 } as const;
  for (const [key, kb] of Object.entries(limits) as [keyof typeof limits, number][]) {
    const path = profile.avatar[key];
    assert.match(path, /^\/[a-z0-9-]+\.webp$/, key);
    const file = new URL(`../../public${path}`, import.meta.url);
    assert.ok(existsSync(file), `${path} is missing from public/`);
    const bytes = statSync(file).size;
    assert.ok(bytes <= kb * 1024, `${path} is ${bytes} bytes, over ${kb} KB`);
  }
});

/* ---------- page copy (content/pages.ts) and skills ---------- */

/** Every string in a value, deep. */
function strings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(strings);
  if (value && typeof value === "object") return Object.values(value).flatMap(strings);
  return [];
}

test("about chapters run in order with the three boards on the up line", () => {
  const chapters = pages.about.chapters;
  const ids = chapters.map((c) => c.id);
  assert.deepEqual(ids, ["village", "shop-floor", "farmers", "growth", "bim", "teaching", "through-line"]);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(
    chapters.flatMap((c) => c.board ?? []),
    [0, 1, 2],
  );
  for (const c of chapters) {
    if (c.board !== undefined) assert.ok(copy.upline[c.board], `${c.id}: board ${c.board}`);
    assert.ok(c.title.trim(), `${c.id}: title`);
    assert.ok(c.body.length > 0, `${c.id}: body`);
    for (const p of c.body) assert.ok(p.trim().length > 0, `${c.id}: empty paragraph`);
  }
  assert.deepEqual(
    chapters.map((c) => c.ref),
    [undefined, "biryani-in-cage-web", "kisan-saathi", "growth-engines", "bim-automation-suite", "knowai", undefined],
  );
});

// Names that must never appear sit on the private lists, which G2 checks in the build. Here only the wording around
// them is checked.
test("page copy keeps the hometown wording and drops the second programme", () => {
  const text = strings(pages).join("\n");
  assert.ok(pages.about.lead.includes("a village near Deoghar"));
  assert.ok(strings(pages.about.chapters[0]).some((s) => s.includes("near Deoghar")));
  // In prose (ids aside), the village is only ever "a village near Deoghar".
  for (const s of strings(pages).filter((x) => x.includes(" ")))
    assert.doesNotMatch(s, /\bvillages?\b(?! near Deoghar)/i, s);
  assert.doesNotMatch(text, /post-?graduate|diploma|\bMBA\b|management|2026\s*[–-]\s*(20)?28/i);
  assert.ok(pages.about.lead.includes("BIT Mesra"));
});

test("science-congress copy says what happened and never claims a win", () => {
  const text = [...strings(pages.about.chapters), ...strings(pages.creator.film)];
  for (const t of text) assert.ok(!/\b(won|win|winner|champion)\b/i.test(t), t);
  assert.ok(pages.about.chapters[0].body.some((p) => p.includes("national round")));
  assert.ok(pages.about.chapters[0].body.some((p) => p.includes("“Child Scientist”")));
});

test("contact labels are the four from the spec", () => {
  assert.deepEqual(
    pages.contact.labels.map((l) => l.id),
    ["hello", "collaborate", "build", "question"],
  );
  for (const l of pages.contact.labels) assert.ok(l.name && l.description, l.id);
  assert.ok(pages.contact.sent.includes("I read every message myself"));
});

test("skills are the four groups from the latest resume", () => {
  assert.deepEqual(
    skills.map((g) => g.name),
    ["Languages", "Automation and AI", "Frameworks and libraries", "Tools"],
  );
  const items = skills.flatMap((g) => g.items);
  assert.equal(items.length, 26);
  assert.equal(new Set(items.map((i) => i.toLowerCase())).size, items.length);
  assert.deepEqual(skills[0].items, ["Python", "C", "C++", "JavaScript", "SQL", "HTML"]);
});

test("Kisan Saathi, the studio and U-Cut have one workflow each; KnowAi has its launch release", () => {
  const flow = (slug: string) => {
    const actions = getProject(slug)?.actions ?? [];
    assert.equal(actions.length, 1, slug);
    const w = actions[0];
    // every job's needs point at a job listed before it, so the run graph draws left to right
    const seen = new Set<string>();
    for (const j of w.jobs) {
      for (const n of j.needs ?? []) assert.ok(seen.has(n), `${slug}: ${j.id} needs ${n}`);
      assert.ok(j.steps.length > 0, `${slug}: ${j.id} steps`);
      seen.add(j.id);
    }
    return w;
  };
  const ks = flow("kisan-saathi");
  assert.deepEqual([ks.file, ks.name, ks.status], ["diagnose.yml", "Leaf photo to advice", "success"]);
  assert.deepEqual(ks.jobs.map((j) => j.id), ["photo", "diagnose", "advise"]);
  assert.equal(ks.jobs[1].tool, "TensorFlow.js");

  const studio = flow("studio");
  assert.deepEqual([studio.file, studio.name, studio.status], ["make-a-reel.yml", "Make a reel", "success"]);
  assert.deepEqual(studio.jobs.map((j) => j.id), ["plan", "script", "voice", "animate", "render", "cover", "post"]);
  const job = (id: string) => studio.jobs.find((j) => j.id === id);
  assert.deepEqual(job("voice")?.needs, ["script"]);
  assert.deepEqual(job("animate")?.needs, ["script"]);
  assert.deepEqual(job("render")?.needs, ["voice", "animate"]);
  assert.deepEqual(getProject("studio")?.issues?.map((i) => [i.n, i.state]), [[1, "open"]]);

  const uc = flow("u-cut");
  assert.deepEqual([uc.file, uc.name, uc.status], ["dump-to-reel.yml", "Photo dump to reel", "in-progress"]);
  assert.deepEqual(uc.jobs.map((j) => j.id), ["sort", "template", "render", "mp4"]);
  assert.deepEqual(getProject("u-cut")?.issues?.map((i) => [i.n, i.state]), [[1, "open"]]);

  assert.deepEqual(
    getProject("knowai")?.releases?.map((r) => [r.tag, r.name, r.date, r.kind]),
    [["v1.0", "KnowAi goes live", "2026-11-01", "latest"]],
  );
});

test("the BIM item on the now board points at the suite", () =>
  assert.equal(now.items.find((i) => i.title === "R&D in BIM automation")?.project, "bim-automation-suite"));

test("the Hinglish line appears once, in the creator copy", () => {
  assert.equal(pages.creator.tape, "Agli reel mein milte hain.");
  const all = strings([profile, copy, getProjects(), experience, education, achievements, channels, reels, now, timeline, tour, facts, pages, skills]);
  assert.equal(all.filter((s) => /milte/i.test(s)).length, 1);
});
