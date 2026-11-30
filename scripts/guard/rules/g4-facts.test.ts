import { test } from "node:test";
import assert from "node:assert/strict";
import { g4 } from "./g4-facts.ts";
import { makeBundle, makeCtx, makeProject } from "../fixtures/bundle.ts";
import type { FactId } from "../../../content/facts.ts";

const bogus = "no-such-fact" as FactId;

test("g4 rejects an unknown fact id at runtime", () => {
  const ctx = makeCtx({
    content: makeBundle({
      projects: [
        makeProject({
          outcomes: [{ fact: bogus }],
          chip: bogus,
          diffs: [{ file: "f", before: [], after: [], facts: [bogus] }],
        }),
      ],
    }),
  });
  assert.equal(g4(ctx).length, 3);
});

test("g4 rejects a confirm fact in every env, referenced or not", () => {
  const base = makeBundle();
  const facts = {
    ...base.facts,
    "ks-users": { ...base.facts["ks-users"], confirm: true },
  } as typeof base.facts;
  for (const env of ["development", "preview", "production"] as const) {
    const referenced = makeProject({ outcomes: [{ fact: "ks-users" }] });
    for (const projects of [[referenced], []]) {
      const v = g4(makeCtx({ content: makeBundle({ facts, projects }), env }));
      assert.deepEqual(
        v.map((x) => [x.file, x.path]),
        [["content/facts.ts", "facts.ks-users"]],
        env,
      );
    }
  }
  assert.deepEqual(g4(makeCtx({ env: "production" })), []);
});
