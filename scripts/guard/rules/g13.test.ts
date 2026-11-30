import { test } from "node:test";
import assert from "node:assert/strict";
import { g13 } from "./g13-repo.ts";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { makeCtx } from "../fixtures/bundle.ts";
import { readRepoTexts } from "../load-source.ts";

test("g13 flags a tracked private file", () => {
  assert.equal(g13(makeCtx({ repoFiles: ["private/x.md"] })).length, 1);
});

test("g13 flags brief-named files and env files, allows .env.example", () => {
  const ctx = makeCtx({
    repoFiles: [
      "docs/Brief.pdf",
      ".env.local",
      "apps/web/.env",
      ".env.example",
      "src/app/page.tsx",
    ],
  });
  assert.deepEqual(
    g13(ctx).map((v) => v.file),
    ["docs/Brief.pdf", ".env.local", "apps/web/.env"],
  );
});

test("g13 flags any file under the agent notes folder, at any depth", () => {
  const ctx = makeCtx({
    repoFiles: [
      ".superpowers/sdd/.gitignore",
      ".superpowers/xyz/progress.md",
      "apps/web/.superpowers/notes.diff",
      "docs/superpowers.md",
      "src/app/page.tsx",
    ],
  });
  const v = g13(ctx);
  assert.deepEqual(
    v.map((x) => x.file),
    [
      ".superpowers/sdd/.gitignore",
      ".superpowers/xyz/progress.md",
      "apps/web/.superpowers/notes.diff",
    ],
  );
  assert.ok(v.every((x) => x.detail === "agent notes folder file in the repo"));
});

test("g13 passes a clean tree", () => {
  assert.deepEqual(
    g13(makeCtx({ repoFiles: ["content/site.ts", ".env.example"] })),
    [],
  );
});

test("g13 masks terms inside offending paths", () => {
  const v = g13(
    makeCtx({
      repoFiles: ["private/zor-blax-notes.md", "docs/vrintok-brief.md"],
    }),
  );
  assert.equal(v.length, 2);
  const text = JSON.stringify(v).toLowerCase();
  assert.ok(!text.includes("zor-blax") && !text.includes("vrintok"));
});

test("g13 fails a tracked .gitattributes with export-ignore, at any depth", () => {
  const root = mkdtempSync(join(tmpdir(), "g13-attr-"));
  try {
    mkdirSync(join(root, "sub"));
    writeFileSync(join(root, ".gitattributes"), "* text=auto\n");
    writeFileSync(join(root, "sub", ".gitattributes"), "docs/** export-ignore\n");
    const repoFiles = [".gitattributes", "sub/.gitattributes"];
    const v = g13(makeCtx({ repoFiles, repoTexts: readRepoTexts(root, repoFiles) }));
    assert.deepEqual(
      v.map((x) => x.file),
      ["sub/.gitattributes"],
    );
    writeFileSync(join(root, "sub", ".gitattributes"), "*.png binary\n");
    assert.deepEqual(
      g13(makeCtx({ repoFiles, repoTexts: readRepoTexts(root, repoFiles) })),
      [],
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
