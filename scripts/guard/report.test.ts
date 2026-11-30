import { test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { format } from "./report.ts";
import { compileRedactor, configureReport, mask } from "./terms.ts";
import type { Terms } from "./types.ts";
import { g1 } from "./rules/g1-scoped.ts";
import { g2 } from "./rules/g2-everywhere.ts";
import { g13 } from "./rules/g13-repo.ts";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  listRepoFiles,
  listRepoFilesWithMode,
  loadSourceContext,
  readRepoImages,
} from "./load-source.ts";
import { collectText } from "./text.ts";
import {
  canaryTerms,
  makeBundle,
  makeCtx,
  makeProject,
} from "./fixtures/bundle.ts";

test("report masks matched terms", () => {
  const [v] = g1(
    makeCtx({
      content: makeBundle({ projects: [makeProject({ oneLiner: "zorblax" })] }),
    }),
  );
  const line = format(v);
  assert.ok(!line.toLowerCase().includes("zorblax"));
  assert.match(line, /^G1 content\/projects\.ts projects\[0\]\.oneLiner z•+x$/);
});

test("collectText walks nested values with paths", () => {
  assert.deepEqual(collectText({ a: ["x", { b: "y" }], n: 1 }, "root"), [
    { path: "root.a[0]", text: "x" },
    { path: "root.a[1].b", text: "y" },
  ]);
});

test("loadSourceContext reads a given root, and treats a missing case-studies folder as empty", async () => {
  const content = fileURLToPath(new URL("../../content/", import.meta.url));
  const dir = mkdtempSync(join(tmpdir(), "guard-"));
  try {
    cpSync(content, join(dir, "content"), { recursive: true });
    rmSync(join(dir, "content", "case-studies"), {
      recursive: true,
      force: true,
    });
    writeFileSync(join(dir, "package.json"), '{ "type": "module" }\n');
    const ctx = await loadSourceContext(dir, {
      terms: canaryTerms,
      walk: true,
    });
    assert.deepEqual(ctx.mdx, {});
    assert.equal(ctx.repoMode, "walk");
    assert.ok(ctx.repoFiles.includes("content/site.ts"));
    assert.ok(ctx.content.projects.length > 0);
    mkdirSync(join(dir, "content", "case-studies"));
    writeFileSync(join(dir, "content", "case-studies", "demo.mdx"), "# Demo\n");
    const withMdx = await loadSourceContext(dir, {
      terms: canaryTerms,
      walk: true,
    });
    assert.deepEqual(withMdx.mdx, { demo: "# Demo\n" });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("real content passes G1, G2 and G13", async () => {
  const root = fileURLToPath(new URL("../../", import.meta.url));
  const ctx = await loadSourceContext(root, { terms: canaryTerms });
  for (const rule of [g1, g2, g13]) assert.deepEqual(rule(ctx), []);
});

test("listRepoFiles falls back to a filesystem walk outside a repository, skipping build and store folders", () => {
  const dir = mkdtempSync(join(tmpdir(), "guard-"));
  try {
    mkdirSync(join(dir, "a"));
    for (const skip of [
      "node_modules",
      ".pnpm-store",
      ".vercel",
      ".turbo",
      "coverage",
    ]) {
      mkdirSync(join(dir, skip));
      writeFileSync(join(dir, skip, "y.txt"), "y");
    }
    writeFileSync(join(dir, "a", "x.txt"), "x");
    writeFileSync(join(dir, "root.txt"), "r");
    assert.deepEqual(listRepoFiles(dir), ["a/x.txt", "root.txt"]);
    assert.deepEqual(listRepoFilesWithMode(dir), {
      files: ["a/x.txt", "root.txt"],
      mode: "walk",
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("listRepoFilesWithMode uses git in the repo unless a walk is asked for", (t) => {
  const root = fileURLToPath(new URL("../../", import.meta.url));
  // The pre-commit hook runs the tests on an exported index, which has no .git.
  if (!existsSync(join(root, ".git"))) return t.skip("not a git checkout");
  const git = listRepoFilesWithMode(root);
  assert.equal(git.mode, "git");
  assert.ok(git.files.includes("package.json"));
  assert.ok(!git.files.some((f) => f.startsWith("node_modules/")));
  assert.equal(listRepoFilesWithMode(root, { walk: true }).mode, "walk");
});

test("walk skips build folders only at the root", () => {
  const dir = mkdtempSync(join(tmpdir(), "guard-"));
  try {
    for (const d of [
      "coverage",
      ".next",
      "src/app/coverage",
      "src/.next",
      "a/node_modules",
      "node_modules",
    ])
      mkdirSync(join(dir, d), { recursive: true });
    for (const f of [
      "coverage/a.ts",
      ".next/b.ts",
      "src/app/coverage/a.ts",
      "src/.next/c.ts",
      "a/node_modules/b.ts",
      "node_modules/c.ts",
    ])
      writeFileSync(join(dir, f), "x");
    assert.deepEqual(listRepoFilesWithMode(dir, { walk: true }).files, [
      "src/.next/c.ts",
      "src/app/coverage/a.ts",
    ]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("repo images carry their bytes", () => {
  const dir = mkdtempSync(join(tmpdir(), "guard-"));
  try {
    writeFileSync(join(dir, "a.png"), Buffer.from([1, 2, 3]));
    const [img] = readRepoImages(dir, ["a.png", "gone.png"]);
    assert.equal(img.bytes, 3);
    assert.deepEqual([...img.data], [1, 2, 3]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("index mode names list positions and never letters", () => {
  const terms: Terms = {
    ...canaryTerms,
    scoped: ["alpha-canary", "zorblax"],
    everywhere: ["vrintok"],
    employer: ["skreeb"],
  };
  configureReport("index", terms);
  try {
    assert.equal(mask("zorblax"), "S#2");
    assert.equal(mask("vrintok"), "E#1");
    assert.equal(mask("skreeb"), "M#1");
    assert.equal(mask(terms.publicEverywhere[0]), "P#1");
    assert.equal(mask(terms.buzzwords[1]), "B#2");
    const [v] = g1(
      makeCtx({
        terms,
        content: makeBundle({
          projects: [makeProject({ oneLiner: "zorblax" })],
        }),
      }),
    );
    const line = format(v);
    assert.ok(!line.toLowerCase().includes("zorblax"));
    assert.ok(!line.includes("•"));
    assert.match(line, /S#2$/);
    assert.equal(
      compileRedactor(terms.scoped)("src/zorblax.ts"),
      "src/S#2.ts",
    );
  } finally {
    configureReport("mask", terms);
  }
  assert.equal(mask("zorblax"), "z•••••x");
});
