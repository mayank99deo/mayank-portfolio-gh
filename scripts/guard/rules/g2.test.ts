import { test } from "node:test";
import assert from "node:assert/strict";
import { g2 } from "./g2-everywhere.ts";
import {
  makeBundle,
  makeCtx,
  makeProject,
  makeExperience,
} from "../fixtures/bundle.ts";
import { publicEverywhere } from "../terms.public.ts";

// Public phrases come from the list itself, so this file passes the repo-wide public-list scan.
const [first, second] = publicEverywhere;

test("g2 flags a public phrase anywhere, including MDX", () => {
  const ctx = makeCtx({
    content: makeBundle({
      experience: [
        makeExperience({ bullets: [`Please ${first.toUpperCase()} now`] }),
      ],
    }),
    mdx: { x: `I am ${second}.` },
  });
  const v = g2(ctx);
  assert.equal(v.length, 2);
  assert.deepEqual(v.map((x) => x.file).sort(), [
    "content/case-studies/x.mdx",
    "content/experience.ts",
  ]);
});

test("g2 flags the everywhere and employer lists in any item, old or new", () => {
  const ctx = makeCtx({
    content: makeBundle({
      experience: [
        makeExperience({
          bullets: ["We shipped Vrintok today."],
          dates: { start: "2019", end: "2020" },
        }),
      ],
      projects: [makeProject({ oneLiner: "We shipped Skreeb today." })],
    }),
  });
  assert.equal(g2(ctx).length, 2);
});

test("g2 reports masked terms only", () => {
  const ctx = makeCtx({
    content: makeBundle({
      projects: [makeProject({ oneLiner: "vrintok" })],
    }),
  });
  const v = g2(ctx);
  assert.equal(v.length, 1);
  assert.ok(!JSON.stringify(v).includes("vrintok"));
});

test("g2 passes clean content", () => {
  assert.deepEqual(g2(makeCtx()), []);
});

test("g2 masks terms in object keys that appear in the path", () => {
  const facts = {
    ...makeBundle().facts,
    "vrintok-users": { value: "1", label: "vrintok" },
  } as unknown as ReturnType<typeof makeBundle>["facts"];
  const v = g2(makeCtx({ content: makeBundle({ facts }) }));
  assert.equal(v.length, 1);
  assert.ok(v[0].path.startsWith("facts.v"));
  assert.ok(!JSON.stringify(v).includes("vrintok"));
});

test("g2 scans page copy and skills with the everywhere and employer lists", () => {
  const base = makeBundle();
  const v = g2(
    makeCtx({
      content: {
        ...base,
        pages: {
          ...base.pages,
          contact: { ...base.pages.contact, lead: "We shipped Vrintok today." },
        },
        skills: [{ name: "Tools", items: ["Skreeb"] }],
      },
    }),
  );
  assert.deepEqual(
    v.map((x) => [x.file, x.path]),
    [
      ["content/pages.ts", "pages.contact.lead"],
      ["content/skills.ts", "skills[0].items[0]"],
    ],
  );
});
