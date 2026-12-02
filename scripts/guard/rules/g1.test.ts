import { test } from "node:test";
import assert from "node:assert/strict";
import type {
  Achievement,
  Experience,
  Project,
  TimelineItem,
} from "../../../content/schema.ts";
import { g1 } from "./g1-scoped.ts";
import {
  makeBundle,
  makeCtx,
  makeProject,
  makeExperience,
} from "../fixtures/bundle.ts";

const withSideProjectText = (s: string) =>
  makeCtx({
    content: makeBundle({
      projects: [makeProject({ oneLiner: `We shipped ${s} today.` })],
    }),
  });

test("g1 catches spacing, hyphen, case and unicode variants", () => {
  for (const s of ["Zorblax", "zor-blax", "zor blax", "ZORBLAXES", "zor‑blax"])
    assert.equal(g1(withSideProjectText(s)).length, 1, s);
});

test("g1 ignores past roles that ended before July 2026", () => {
  const ctx = makeCtx({
    content: makeBundle({
      experience: [
        makeExperience({
          bullets: ["Worked at zorblax."],
          dates: { start: "2024", end: "2025-03" },
        }),
      ],
    }),
  });
  assert.deepEqual(g1(ctx), []);
});

test("g1 covers items running now whatever their framing", () => {
  const ctx = makeCtx({
    content: makeBundle({
      experience: [
        makeExperience({
          framing: "employer",
          bullets: ["Worked at zorblax."],
          dates: { start: "2026-07", end: "present" },
        }),
      ],
    }),
  });
  const v = g1(ctx);
  assert.equal(v.length, 1);
  assert.equal(v[0].rule, "G1");
  assert.equal(v[0].file, "content/experience.ts");
  assert.equal(v[0].path, "experience[0].bullets[0]");
});

test("g1 covers items with a missing end, and starts from 2026-07", () => {
  const open = makeExperience({
    bullets: ["zorblax"],
    dates: { start: "2024" },
  });
  const late = makeExperience({
    bullets: ["zorblax"],
    dates: { start: "2026-08", end: "2026-09" },
  });
  assert.equal(
    g1(makeCtx({ content: makeBundle({ experience: [open, late] }) })).length,
    2,
  );
});

test("g1 covers spans that end from 2026-07, a bare year end counting as December", () => {
  const ends = (end: Experience["dates"]["end"]) =>
    makeCtx({
      content: makeBundle({
        experience: [
          makeExperience({
            bullets: ["zorblax"],
            dates: { start: "2025", end },
          }),
        ],
      }),
    });
  assert.equal(g1(ends("2026")).length, 1);
  assert.equal(g1(ends("2026-07")).length, 1);
  assert.equal(g1(ends("2026-06")).length, 0);
  assert.equal(g1(ends("2025")).length, 0);
});

test("g1 does not match inside other words", () => {
  const ctx = makeCtx({
    terms: { ...makeCtx().terms, scoped: ["dwix"] },
    content: makeBundle({
      projects: [makeProject({ oneLiner: "The dwixorvel steers." })],
    }),
  });
  assert.deepEqual(g1(ctx), []);
});

test("g1 covers profile, copy, now, channels, reels and tour text", () => {
  const base = makeBundle();
  const ctx = makeCtx({
    content: {
      ...base,
      profile: { ...base.profile, bio: "A note on plum quat." },
    },
  });
  const v = g1(ctx);
  assert.equal(v.length, 1);
  assert.equal(v[0].file, "content/site.ts");
  assert.equal(v[0].path, "profile.bio");
});

test("g1 scans MDX of in-scope projects only", () => {
  const inScope = makeProject({ slug: "a" });
  const outScope = makeProject({
    slug: "b",
    framing: "past-role",
    dates: { start: "2024", end: "2025" },
  });
  const ctx = makeCtx({
    content: makeBundle({ projects: [inScope, outScope] }),
    mdx: { a: "# Title\nwith zorblax", b: "with zorblax" },
  });
  const v = g1(ctx);
  assert.equal(v.length, 1);
  assert.equal(v[0].file, "content/case-studies/a.mdx");
});

test("g1 reports masked terms only", () => {
  const v = g1(withSideProjectText("zorblax"))[0];
  assert.ok(!JSON.stringify(v).toLowerCase().includes("zorblax"));
  assert.ok(!JSON.stringify(v).toLowerCase().includes("zor-blax"));
});

test("g1 scans MDX files whose slug has no matching project", () => {
  const ctx = makeCtx({ mdx: { orphan: "with zorblax" } });
  const v = g1(ctx);
  assert.equal(v.length, 1);
  assert.equal(v[0].file, "content/case-studies/orphan.mdx");
});

test("g1 scans fact labels and values referenced by in-scope items", () => {
  const facts = {
    ...makeBundle().facts,
    "canary-fact": { value: "9", label: "zorblax users" },
  } as unknown as ReturnType<typeof makeBundle>["facts"];
  const ref = { fact: "canary-fact" } as unknown as Project["outcomes"][number];
  const inScope = makeProject({ outcomes: [ref] });
  const v = g1(
    makeCtx({ content: makeBundle({ facts, projects: [inScope] }) }),
  );
  assert.equal(v.length, 1);
  assert.equal(v[0].file, "content/facts.ts");
  assert.equal(v[0].path, "facts.canary-fact.label");
  const out = makeProject({
    framing: "past-role",
    dates: { start: "2024", end: "2025" },
    outcomes: [ref],
  });
  assert.deepEqual(
    g1(makeCtx({ content: makeBundle({ facts, projects: [out] }) })),
    [],
  );
});

test("g1 scans timeline items under the same framing and date rule", () => {
  const item = (over: object) =>
    ({
      id: "t",
      title: "zorblax",
      framing: "past-role",
      kind: "span",
      start: "2024",
      end: "2025",
      ...over,
    }) as TimelineItem;
  const run = (t: TimelineItem) =>
    g1(makeCtx({ content: makeBundle({ timeline: [t] }) }));
  assert.equal(run(item({})).length, 0);
  assert.equal(run(item({ framing: "side-project" })).length, 1);
  assert.equal(run(item({ end: "present" })).length, 1);
  assert.equal(run(item({ start: "2026-08", end: "2026-09" })).length, 1);
});

test("g1 masks terms in an MDX slug used as the file name", () => {
  const v = g1(makeCtx({ mdx: { "zorblax-story": "with zorblax" } }));
  assert.equal(v.length, 1);
  assert.ok(!JSON.stringify(v).toLowerCase().includes("zorblax"));
  assert.ok(v[0].file.startsWith("content/case-studies/z"));
});

test("g1 scans achievements that are undated or dated from July 2026, and their facts", () => {
  const a = (over: object) =>
    ({
      id: "a",
      title: "t",
      detail: "We shipped zorblax today.",
      badge: "b",
      ...over,
    }) as Achievement;
  const run = (x: Achievement) =>
    g1(makeCtx({ content: makeBundle({ achievements: [x] }) }));
  const undated = run(a({}));
  assert.equal(undated.length, 1);
  assert.equal(undated[0].file, "content/achievements.ts");
  assert.equal(undated[0].path, "achievements[0].detail");
  assert.equal(run(a({ when: "2026-11" })).length, 1);
  assert.equal(run(a({ when: "2026" })).length, 1);
  assert.deepEqual(run(a({ when: "2022" })), []);
  assert.deepEqual(run(a({ when: "2026-06" })), []);
  const facts = {
    ...makeBundle().facts,
    "canary-fact": { value: "9", label: "zorblax" },
  } as unknown as ReturnType<typeof makeBundle>["facts"];
  const withFact = a({ detail: "plain", fact: "canary-fact" });
  const v = g1(
    makeCtx({ content: makeBundle({ facts, achievements: [withFact] }) }),
  );
  assert.deepEqual(
    v.map((x) => x.path),
    ["facts.canary-fact.label"],
  );
});

test("g1 scans page copy and skills with the scoped list", () => {
  const base = makeBundle();
  const inPages = g1(
    makeCtx({
      content: {
        ...base,
        pages: {
          ...base.pages,
          about: {
            ...base.pages.about,
            chapters: [
              { id: "c", title: "A title", body: ["A note on plum quat."] },
            ],
          },
        },
      },
    }),
  );
  assert.deepEqual(
    inPages.map((v) => [v.rule, v.file, v.path]),
    [["G1", "content/pages.ts", "pages.about.chapters[0].body[0]"]],
  );
  const inSkills = g1(
    makeCtx({
      content: { ...base, skills: [{ name: "Tools", items: ["Zorblax"] }] },
    }),
  );
  assert.deepEqual(
    inSkills.map((v) => [v.rule, v.file, v.path]),
    [["G1", "content/skills.ts", "skills[0].items[0]"]],
  );
  assert.ok(
    !JSON.stringify([...inPages, ...inSkills])
      .toLowerCase()
      .includes("zorblax"),
  );
  assert.deepEqual(g1(makeCtx()), []);
});
