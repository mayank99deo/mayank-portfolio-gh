import { test } from "node:test";
import assert from "node:assert/strict";
import { g17, LIME_FILES, LIME_HEX, TOKEN_FILE } from "./g17-lime.ts";
import { makeCtx } from "../fixtures/bundle.ts";

const run = (path: string, text: string) =>
  g17(makeCtx({ repoTexts: [{ path, text }] }));

test("g17 keeps lime hex in tokens and lime tokens in the avatar and reel files", () => {
  assert.equal(run("src/styles/sheet.css", "a{fill:url(%23B5D556)}").length, 1);
  assert.equal(run("src/styles/sheet.css", "a{color:#d9ff6e}").length, 1);
  assert.equal(
    run("src/styles/sheet.css", "color:var(--color-wall)").length,
    1,
  );
  assert.equal(run("src/styles/sheet.css", "--color-hot: red").length, 1);
  assert.equal(run("src/x.tsx", 'className="bg-wall p-2"').length, 1);
  assert.equal(run("src/x.tsx", 'className="hover:text-hot"').length, 1);

  assert.deepEqual(
    run(TOKEN_FILE, "--color-wall:#b5d556;--color-hot:#C9F26B;"),
    [],
  );
  assert.deepEqual(
    run("src/styles/avatar.css", "a{color:var(--color-wall)}"),
    [],
  );
  assert.deepEqual(
    run("src/styles/reels.css", "a{background:var(--color-hot)}"),
    [],
  );
  assert.deepEqual(run("src/styles/avatar.css", 'x="bg-wall"'), []);
  // hex belongs to the token file only
  assert.equal(run("src/styles/avatar.css", "a{color:#b5d556}").length, 1);
  assert.equal(run("src/styles/reels.css", "a{color:#b7f34a}").length, 1);
  assert.deepEqual(LIME_FILES, [
    TOKEN_FILE,
    "src/styles/avatar.css",
    "src/styles/reels.css",
  ]);
  assert.equal(LIME_HEX.length, 4);
});

test("g17 ignores ordinary words, longer hex and files outside src", () => {
  assert.deepEqual(
    run("src/x.tsx", "// fire-wall and piping-hot, a brick wall, hot take"),
    [],
  );
  assert.deepEqual(run("src/x.css", "a{color:#b5d5567f0}"), []);
  assert.deepEqual(run("src/x.css", "a{color:#b5d55}"), []);
  assert.deepEqual(run("docs/x.css", "a{color:#b5d556}"), []);
  assert.deepEqual(run("scripts/guard/x.ts", "--color-wall"), []);
});

test("g17 reports once per file and kind, with masked paths", () => {
  const v = run(
    "src/zorblax.css",
    "#b5d556 #d9ff6e var(--color-wall) var(--color-hot)",
  );
  assert.deepEqual(
    v.map((x) => x.detail),
    [
      "lime hex outside the token file",
      "lime token outside the avatar and reel files",
    ],
  );
  assert.ok(!JSON.stringify(v).includes("zorblax"));
});
