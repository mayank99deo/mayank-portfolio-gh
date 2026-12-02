import { test } from "node:test";
import assert from "node:assert/strict";
import { embedSrc, watchHref } from "./embed.ts";

test("embed URLs use the privacy hosts and refuse bad ids", () => {
  assert.equal(
    embedSrc("youtube", "abcdefghijk"),
    "https://www.youtube-nocookie.com/embed/abcdefghijk?autoplay=1&playsinline=1&rel=0",
  );
  assert.equal(
    embedSrc("instagram", "Cabc_12-x"),
    "https://www.instagram.com/reel/Cabc_12-x/embed/",
  );
  for (const bad of ["../x", "", "a b", "abcdefghijk/../x"]) {
    assert.throws(() => embedSrc("youtube", bad), bad);
    assert.throws(() => embedSrc("instagram", bad), bad);
    assert.throws(() => watchHref("youtube", bad), bad);
  }
  assert.throws(() => embedSrc("youtube", "short"));
});

test("watch links open the reel on its own site", () => {
  assert.equal(
    watchHref("youtube", "abcdefghijk"),
    "https://www.youtube.com/watch?v=abcdefghijk",
  );
  assert.equal(
    watchHref("instagram", "Cabc_12-x"),
    "https://www.instagram.com/reel/Cabc_12-x/",
  );
});
