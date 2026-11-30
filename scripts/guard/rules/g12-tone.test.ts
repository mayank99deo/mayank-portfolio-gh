import { test } from "node:test";
import assert from "node:assert/strict";
import { g12 } from "./g12-tone.ts";
import { makeBundle, makeCtx, makeProject } from "../fixtures/bundle.ts";

test("g12 warns but does not fail", () => {
  const ctx = makeCtx({
    content: makeBundle({
      projects: [makeProject({ oneLiner: "I am passionate about this" })],
    }),
    mdx: { x: "Passionate again" },
  });
  const v = g12(ctx);
  assert.equal(v.length, 2);
  assert.ok(v.every((x) => x.rule === "G12" && x.level === "warn"));
  // makeCtx() holds the synthetic bundle, so real copy (which may gain a buzzword) never fails this test.
  assert.deepEqual(g12(makeCtx()), []);
});
