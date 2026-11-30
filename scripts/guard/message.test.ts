import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import assert from "node:assert/strict";
import { scanMessage } from "./message.ts";
import { canaryTerms } from "./fixtures/bundle.ts";
import { publicEverywhere } from "./terms.public.ts";

const TRAILER = "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>";
const msg = (subject: string, body = "") =>
  `${subject}\n\n${body}${body ? "\n\n" : ""}${TRAILER}\n`;
const details = (m: string) => scanMessage(m, canaryTerms).map((v) => v.detail);

test("a clean message with the co-author trailer passes", () => {
  assert.deepEqual(scanMessage(msg("feat: add the tour"), canaryTerms), []);
  const signed = msg(
    "fix: tidy",
    "Signed-off-by: Mayank Narayan <309304990+mayank99deo@users.noreply.github.com>",
  );
  assert.deepEqual(scanMessage(signed, canaryTerms), []);
});

test("each private list and the public list fail the message", () => {
  for (const term of [
    canaryTerms.scoped[0],
    canaryTerms.scoped[1],
    canaryTerms.everywhere[0],
    canaryTerms.employer[0],
    publicEverywhere[0],
  ]) {
    const v = scanMessage(msg(`feat: ${term.toUpperCase()} page`), canaryTerms);
    assert.equal(v.length, 1, term);
    assert.equal(v[0].file, "(commit message)");
    assert.ok(!JSON.stringify(v).toLowerCase().includes(term), term);
  }
});

test("identifier patterns fail the message and are not echoed", () => {
  const phone = ["90000", "00000"].join(" ");
  const email = ["nobody", "example.test"].join("@");
  assert.deepEqual(details(msg("fix: tidy", `Ring ${phone} or ${email}`)), [
    "phone number",
    "email address not on the allowlist",
  ]);
  assert.ok(
    !JSON.stringify(scanMessage(msg(phone), canaryTerms)).includes("00000"),
  );
});

test("text below the scissors line is ignored", () => {
  const m = `feat: tidy\n\n${TRAILER}\n# ------------------------ >8 ------------------------\n+ ${canaryTerms.everywhere[0]}\n`;
  assert.deepEqual(scanMessage(m, canaryTerms), []);
});

test("comment lines are dropped first, as git does after the hook", () => {
  const template = [
    "feat: tidy",
    "",
    TRAILER,
    "# Please enter the commit message for your changes.",
    "# Changes to be committed:",
    `#\tnew file:   docs/${canaryTerms.everywhere[0]}.md`,
    `#\tnew file:   docs/${["90000", "00000"].join("")}.md`,
    "",
  ].join("\n");
  assert.deepEqual(scanMessage(template, canaryTerms), []);
});

test("a custom comment character is honoured, and verbatim mode keeps every line", () => {
  const term = canaryTerms.everywhere[0];
  const m = `feat: tidy\n\n${TRAILER}\n; ${term}\n`;
  assert.deepEqual(scanMessage(m, canaryTerms, { commentChar: ";" }), []);
  assert.equal(scanMessage(m, canaryTerms).length, 1);
  const hashed = `feat: tidy\n\n# ${term}\n`;
  assert.equal(
    scanMessage(hashed, canaryTerms, { commentChar: null }).length,
    1,
  );
});

test("allow phrases are blanked for the scoped list only", () => {
  const [allowA] = canaryTerms.scopedCodeAllow;
  assert.deepEqual(
    scanMessage(msg(`feat: ${allowA} palette`), canaryTerms),
    [],
  );
  const noAllow = { ...canaryTerms, scopedCodeAllow: [] };
  assert.equal(scanMessage(msg(`feat: ${allowA} palette`), noAllow).length, 1);
  const withEverywhere = {
    ...canaryTerms,
    scopedCodeAllow: [`${canaryTerms.everywhere[0]} widget`],
  };
  assert.equal(
    scanMessage(
      msg(`feat: ${canaryTerms.everywhere[0]} widget`),
      withEverywhere,
    ).length,
    1,
  );
});

test("on GitHub Actions the commit-msg hook prints list indices, never letters", () => {
  const dir = mkdtempSync(join(tmpdir(), "guard-msg-"));
  try {
    const file = join(dir, "MSG");
    writeFileSync(file, msg("feat: zorblax and vrintok page"));
    const script = fileURLToPath(new URL("./commit-msg.ts", import.meta.url));
    const r = spawnSync(
      process.execPath,
      [script, "--no-env-file", "--verbatim", file],
      {
        encoding: "utf8",
        env: {
          ...process.env,
          GITHUB_ACTIONS: "true",
          GUARD_REPORT: "mask",
          GUARD_TERMS_SCOPED: "alpha-canary,zorblax",
          GUARD_TERMS_EVERYWHERE: "vrintok",
        },
      },
    );
    assert.equal(r.status, 1);
    assert.match(r.stderr, /G15 \(commit message\) message S#2/);
    assert.match(r.stderr, /G15 \(commit message\) message E#1/);
    assert.ok(!/zorblax|vrintok|•/i.test(r.stderr));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
