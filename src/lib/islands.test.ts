import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, relative } from "node:path";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const ISLANDS = "src/components/islands/";

function sourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const e of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
    const rel = `${dir}/${e.name}`;
    if (e.isDirectory()) out.push(...sourceFiles(rel));
    else if (/\.(ts|tsx|js|jsx|mjs)$/.test(e.name)) out.push(rel);
  }
  return out;
}

// React's browser-component directive is the one "use …" prologue that is neither "use strict" nor the server-action
// directive. Matched by shape so the word itself never has to be written here.
const PROLOGUE = /^(?:\s|\/\/[^\n]*\n|\/\*[\s\S]*?\*\/)*(["'])use ([a-z]+)\1/;
function isIsland(text: string): boolean {
  const m = PROLOGUE.exec(text);
  return !!m && m[2] !== "strict" && m[2] !== "server";
}

const files = sourceFiles("src").map((path) => ({
  path,
  text: readFileSync(join(ROOT, path), "utf8"),
}));
const islands = files.filter((f) => isIsland(f.text));

test("islands live only in src/components/islands", () => {
  assert.ok(
    islands.some((f) => f.path === `${ISLANDS}page-behaviour.tsx`),
    "the sign-off armer is found as an island",
  );
  assert.deepEqual(
    islands.map((f) => f.path).filter((p) => !p.startsWith(ISLANDS)),
    [],
  );
});

test("the directive check reads only the first statement", () => {
  assert.equal(isIsland(`"use strict";\nexport {}`), false);
  assert.equal(isIsland(`export const a = 1;\n"use x";`), false);
  assert.equal(isIsland(`// note\n/* more */\n'use x';\nexport {}`), true);
});

const IMPORT = /(?:from\s*|import\s*\(\s*|import\s+)["']([^"']+)["']/g;
// Content and the modules that read it stay on the server: islands get plain strings and numbers as props.
const SERVER_ONLY =
  /(^|\/)content\/|^@content\/|(^|\/)lib\/(content|career|home|cards|work|repo|studio|about|board|resume|github)(\.ts)?$/;

test("islands never import content or the modules that read it", () => {
  for (const f of islands) {
    const specs = [...f.text.matchAll(IMPORT)].map((m) => m[1]);
    const bad = specs.filter((s) => SERVER_ONLY.test(s));
    assert.deepEqual(bad, [], relative(ROOT, join(ROOT, f.path)));
  }
  assert.ok(SERVER_ONLY.test("../../content/site.ts"));
  assert.ok(SERVER_ONLY.test("@content/site"));
  assert.ok(SERVER_ONLY.test("@/lib/content"));
  assert.ok(SERVER_ONLY.test("../../lib/career.ts"));
  assert.ok(SERVER_ONLY.test("@/lib/cards"));
  for (const name of ["work", "repo", "studio", "about", "board", "resume", "github"]) {
    assert.ok(SERVER_ONLY.test(`@/lib/${name}`), name);
    assert.ok(SERVER_ONLY.test(`../../lib/${name}.ts`), name);
  }
  assert.ok(!SERVER_ONLY.test("@/lib/track-order"));
  assert.ok(!SERVER_ONLY.test("@/lib/fuzzy"));
  // Browser-safe helpers whose names start like a server-only module stay importable.
  for (const name of [
    "work-filter",
    "contact",
    "embed",
    "repository",
    "about-hint",
  ])
    assert.ok(!SERVER_ONLY.test(`@/lib/${name}`), name);
});
