import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { g15, inScopedArea, PUBLIC_LIST_FILE } from "./g15-repo-text.ts";
import { readRepoTexts } from "../load-source.ts";
import { canaryTerms, makeCtx } from "../fixtures/bundle.ts";
import { publicEverywhere } from "../terms.public.ts";

// Canary values come from the fixture lists or are assembled at runtime, so this file passes G15 itself.
const SCOPED = canaryTerms.scoped[0];
const EVERYWHERE = canaryTerms.everywhere[0];
const EMPLOYER = canaryTerms.employer[0];
const PHRASE = publicEverywhere[0];
const PHONE = ["90000", "00000"].join(" ");

const run = (files: Record<string, string>) =>
  g15(
    makeCtx({
      repoTexts: Object.entries(files).map(([path, text]) => ({ path, text })),
    }),
  );
const where = (v: ReturnType<typeof run>) =>
  v.map((x) => `${x.file} ${x.path}`);

test("the everywhere and employer lists apply to every file", () => {
  const v = run({
    "docs/notes.md": `# Notes\n\nWe shipped ${EVERYWHERE} today.\n`,
    "src/app/page.tsx": `// ${EMPLOYER}\nexport default function Page() {}\n`,
    "content/site.ts": `// ${EVERYWHERE}\n`,
    "public/x.svg": `<svg><title>${EMPLOYER}</title></svg>`,
  });
  assert.deepEqual(where(v), [
    "docs/notes.md line 3",
    "src/app/page.tsx line 1",
    "content/site.ts line 1",
    "public/x.svg line 1",
  ]);
  assert.ok(v.every((x) => x.rule === "G15" && x.level === "fail"));
});

test("the scoped list applies to src, scripts, root markdown and .github only", () => {
  const text = `const a = "We shipped ${SCOPED} today";\n`;
  const v = run({
    "src/app/page.tsx": text,
    "scripts/x.ts": text,
    "CLAUDE.md": text,
    ".github/workflows/ci.yml": text,
    "content/projects.ts": text,
    "docs/notes.md": text,
    "docs/sub/README.md": text,
  });
  assert.deepEqual(where(v), [
    "src/app/page.tsx line 1",
    "scripts/x.ts line 1",
    "CLAUDE.md line 1",
    ".github/workflows/ci.yml line 1",
  ]);
  assert.ok(inScopedArea("AGENTS.md"));
  assert.ok(!inScopedArea("content/site.ts"));
});

test("a line holding only a directive string is not checked against the scoped list", () => {
  const word = SCOPED.replace(/[^a-z]/g, "");
  const v = run({
    "src/app/a.tsx": `"use ${word}";\n\nexport const x = 1;\n`,
    "src/app/b.tsx": `const s = "use ${word} here";\n`,
  });
  assert.deepEqual(where(v), ["src/app/b.tsx line 1"]);
});

test("a directive with a trailing comment is a directive, and the comment is still checked", () => {
  const word = SCOPED.replace(/[^a-z]/g, "");
  const v = run({
    "src/app/a.tsx": `"use ${word}"; // opens the palette\n`,
    "src/app/b.tsx": `'use ${word}' // keeps state\n`,
    "src/app/c.tsx": `"use strict"; // ${SCOPED} note\n`,
    "src/app/d.tsx": `"use ${word}"; const x = 1;\n`,
  });
  assert.deepEqual(where(v), ["src/app/c.tsx line 1", "src/app/d.tsx line 1"]);
});

test("allow phrases are blanked before the scoped scan of code, root docs and paths", () => {
  const [allowA, allowB] = canaryTerms.scopedCodeAllow;
  const files = {
    "src/app/a.tsx": `// ${allowA.toUpperCase()} only\nexport const a = 1;\n`,
    "scripts/b.ts": `// ${allowB}\n`,
    "CLAUDE.md": `Notes on ${allowA}.\n`,
    "src/app/c.tsx": `// ${allowA}, then ${SCOPED} alone\n`,
  };
  assert.deepEqual(where(run(files)), ["src/app/c.tsx line 1"]);
  const paths = g15(makeCtx({ repoFiles: [`src/${allowA}/x.ts`] }));
  assert.deepEqual(paths, []);
});

test("without allow phrases every scoped hit still fails (fail closed)", () => {
  const [allowA] = canaryTerms.scopedCodeAllow;
  const terms = { ...canaryTerms, scopedCodeAllow: [] };
  const v = g15(
    makeCtx({
      terms,
      repoFiles: [`src/${allowA}/x.ts`],
      repoTexts: [{ path: "src/app/a.tsx", text: `// ${allowA}\n` }],
    }),
  );
  assert.deepEqual(
    v.map((x) => x.path),
    ["(file name)", "line 1"],
  );
  assert.ok(!JSON.stringify(v).includes(SCOPED));
});

test("allow phrases never blank the everywhere or employer lists", () => {
  const terms = {
    ...canaryTerms,
    scopedCodeAllow: [`use ${EVERYWHERE}`, `${EMPLOYER} widget`],
  };
  const v = g15(
    makeCtx({
      terms,
      repoTexts: [
        {
          path: "src/app/a.tsx",
          text: `// use ${EVERYWHERE}\n// ${EMPLOYER} widget\n`,
        },
      ],
    }),
  );
  assert.deepEqual(where(v), ["src/app/a.tsx line 1", "src/app/a.tsx line 2"]);
});

test("file names are checked against every list, masked", () => {
  const v = g15(
    makeCtx({
      repoFiles: [
        `public/${EVERYWHERE}-logo.png`,
        `docs/${EMPLOYER}.md`,
        `content/${SCOPED}.ts`,
        `assets/${PHRASE.replace(/ /g, "-")}.svg`,
        "src/app/page.tsx",
        PUBLIC_LIST_FILE,
      ],
    }),
  );
  assert.equal(v.length, 4);
  assert.ok(v.every((x) => x.rule === "G15" && x.path === "(file name)"));
  const text = JSON.stringify(v).toLowerCase();
  for (const term of [EVERYWHERE, EMPLOYER, SCOPED, PHRASE])
    assert.ok(!text.includes(term), term);
});

test("the public list applies everywhere except the public list file itself", () => {
  const v = run({
    "docs/notes.md": `Please ${PHRASE}.`,
    "src/lib/x.ts": `// ${PHRASE.toUpperCase()}`,
    [PUBLIC_LIST_FILE]: `export const publicEverywhere = [\n  "${PHRASE}",\n];\n`,
  });
  assert.deepEqual(where(v), ["docs/notes.md line 1", "src/lib/x.ts line 1"]);
});

test("the public list file is still checked outside its own entries", () => {
  const terms = { ...canaryTerms, publicEverywhere: [SCOPED] };
  const v = g15(
    makeCtx({
      terms,
      repoTexts: [
        {
          path: PUBLIC_LIST_FILE,
          text: `export const publicEverywhere = [\n  "${SCOPED}",\n];\n// ${SCOPED}\n`,
        },
      ],
    }),
  );
  assert.deepEqual(where(v), [`${PUBLIC_LIST_FILE} line 4`]);
});

test("identifier patterns apply to every file, with line numbers", () => {
  const v = run({
    "docs/notes.md": `line one\ncall ${PHONE}\n`,
    "src/app/page.tsx": ["// Jharkhand", ["123", "456"].join("")].join("\n"),
  });
  assert.deepEqual(
    v.map((x) => [x.file, x.path, x.detail]),
    [
      ["docs/notes.md", "line 2", "phone number"],
      ["src/app/page.tsx", "(spans lines)", "identifier across a line break"],
    ],
  );
});

test("a term split across lines is still found", () => {
  const [a, b] = canaryTerms.scoped[1].split(" ");
  const v = run({ "docs/y.md": `${a}\n${b}\n`, "CLAUDE.md": `${a}\n${b}\n` });
  assert.deepEqual(where(v), ["CLAUDE.md (spans lines)"]);
});

test("output masks terms and identifiers, including in file names", () => {
  const v = run({
    [`docs/${EVERYWHERE}.md`]: `${EVERYWHERE} ${PHONE}`,
  });
  assert.equal(v.length, 2);
  const text = JSON.stringify(v).toLowerCase();
  assert.ok(!text.includes(EVERYWHERE));
  assert.ok(!/\d{5}/.test(text));
});

test("clean files pass", () => {
  assert.deepEqual(
    run({
      "src/app/page.tsx": '"use strict";\nexport default function Page() {}\n',
      "scripts/guard/budget.json": JSON.stringify({ baselineGzBytes: 134997 }),
      "README.md": "Contact: mayank29deo@gmail.com",
    }),
    [],
  );
});

test("readRepoTexts skips the lockfile, build and dependency trees, binaries and missing files", () => {
  const dir = mkdtempSync(join(tmpdir(), "guard-"));
  try {
    mkdirSync(join(dir, ".next"));
    mkdirSync(join(dir, "node_modules"));
    mkdirSync(join(dir, "src"));
    writeFileSync(join(dir, "pnpm-lock.yaml"), "x");
    writeFileSync(join(dir, ".next", "a.js"), "x");
    writeFileSync(join(dir, "node_modules", "b.js"), "x");
    writeFileSync(join(dir, "src", "c.ts"), "export {};\n");
    writeFileSync(join(dir, "icon.ico"), Buffer.from([0, 1, 2, 0]));
    const files = [
      "pnpm-lock.yaml",
      ".next/a.js",
      "node_modules/b.js",
      "src/c.ts",
      "icon.ico",
      "gone.ts",
    ];
    assert.deepEqual(readRepoTexts(dir, files), [
      { path: "src/c.ts", text: "export {};\n" },
    ]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
