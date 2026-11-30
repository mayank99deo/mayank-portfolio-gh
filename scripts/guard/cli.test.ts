import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { canaryTerms } from "./fixtures/bundle.ts";

const RUN = fileURLToPath(new URL("./run.ts", import.meta.url));
const COMMIT_MSG = fileURLToPath(new URL("./commit-msg.ts", import.meta.url));
const CONTENT = fileURLToPath(new URL("../../content/", import.meta.url));

/** The parent environment without any guard list or Vercel setting, plus the given variables. */
function cleanEnv(
  extra: Record<string, string> = {},
): Record<string, string | undefined> {
  const env: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(process.env))
    if (!/^(GUARD_|VERCEL|CI$|GIT_)/.test(k)) env[k] = v;
  return { ...env, ...extra };
}

const canaryEnv = () =>
  cleanEnv({
    GUARD_TERMS_SCOPED: canaryTerms.scoped.join(","),
    GUARD_TERMS_EVERYWHERE: canaryTerms.everywhere.join(","),
  });

function node(args: string[], env: Record<string, string | undefined>) {
  const r = spawnSync(process.execPath, args, {
    env: env as NodeJS.ProcessEnv,
    encoding: "utf8",
  });
  return { status: r.status, out: `${r.stdout}${r.stderr}` };
}

/** A folder shaped like an exported index: the content modules, a package.json and whatever else is passed. */
function exportDir(files: Record<string, string> = {}): string {
  const dir = mkdtempSync(join(tmpdir(), "guard-cli-"));
  cpSync(CONTENT, join(dir, "content"), { recursive: true });
  writeFileSync(join(dir, "package.json"), '{ "type": "module" }\n');
  for (const [path, text] of Object.entries(files))
    writeFileSync(join(dir, path), text);
  return dir;
}

test("cli: missing lists exit 1 with a config error, without loading .env.local", () => {
  const dir = mkdtempSync(join(tmpdir(), "guard-cli-"));
  try {
    const r = node(
      [RUN, "--source", "--root", dir, "--no-env-file"],
      cleanEnv(),
    );
    assert.equal(r.status, 1);
    assert.match(r.out, /guard config error: GUARD_TERMS_SCOPED is not set/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("cli: --root checks that folder by walking it, and prints list sizes, file count and mode", () => {
  const term = canaryTerms.everywhere[0];
  const dir = exportDir({ "notes.md": `Shipped ${term} today.\n` });
  try {
    const bad = node(
      [RUN, "--source", "--root", dir, "--no-env-file"],
      canaryEnv(),
    );
    assert.equal(bad.status, 1, bad.out);
    assert.match(bad.out, /^G15 notes\.md line 1 /m);
    assert.ok(!bad.out.toLowerCase().includes(term));
    assert.match(
      bad.out,
      /guard: 1 failing · scoped 2 · everywhere 1 · employer 0 · allow 0 · files \d+ · mode walk/,
    );
    rmSync(join(dir, "notes.md"));
    const good = node(
      [RUN, "--source", "--root", dir, "--no-env-file"],
      canaryEnv(),
    );
    assert.equal(good.status, 0, good.out);
    assert.match(good.out, /guard: source clean · .* · mode walk/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("cli: a missing --root folder is a config error", () => {
  const r = node(
    [
      RUN,
      "--source",
      "--root",
      join(tmpdir(), "guard-cli-missing-x"),
      "--no-env-file",
    ],
    canaryEnv(),
  );
  assert.equal(r.status, 1);
  assert.match(r.out, /the --root folder does not exist/);
});

test("cli: commit-msg drops comment lines, and --verbatim keeps them", () => {
  const dir = mkdtempSync(join(tmpdir(), "guard-cli-"));
  try {
    const file = join(dir, "MSG");
    writeFileSync(file, `feat: tidy\n\n# ${canaryTerms.everywhere[0]}\n`);
    const env = canaryEnv();
    assert.equal(node([COMMIT_MSG, "--no-env-file", file], env).status, 0);
    const verbatim = node(
      [COMMIT_MSG, "--no-env-file", "--verbatim", file],
      env,
    );
    assert.equal(verbatim.status, 1);
    assert.ok(!verbatim.out.toLowerCase().includes(canaryTerms.everywhere[0]));
    const missing = node([COMMIT_MSG, "--no-env-file", file], cleanEnv());
    assert.equal(missing.status, 1);
    assert.match(missing.out, /guard config error/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
