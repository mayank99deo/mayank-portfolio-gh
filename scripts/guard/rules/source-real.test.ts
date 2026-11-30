import { test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { loadSourceContext } from "../load-source.ts";
import { g3 } from "./g3-capability.ts";
import { g4 } from "./g4-facts.ts";
import { g5 } from "./g5-numbers.ts";
import { g6 } from "./g6-dates.ts";
import { g7 } from "./g7-links.ts";
import { g8 } from "./g8-public.ts";
import { g14 } from "./g14-identifiers.ts";
import { g15 } from "./g15-repo-text.ts";
import type { GuardEnv } from "../types.ts";
import { canaryTerms } from "../fixtures/bundle.ts";

test("real content passes every source rule", async () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  for (const env of ["production", "preview"] as GuardEnv[]) {
    const ctx = {
      ...(await loadSourceContext(root, { terms: canaryTerms })),
      env,
    };
    for (const rule of [g3, g4, g5, g6, g7, g8, g14])
      assert.deepEqual(rule(ctx), [], `${rule.name} (${env})`);
  }
});

test("the real repo passes the public list and identifier scan", async () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  // Private lists left empty: the canaries in test files would match their own fixture lists.
  const terms = { ...canaryTerms, scoped: [], everywhere: [], employer: [] };
  const ctx = await loadSourceContext(root, { terms });
  assert.ok(ctx.repoTexts.some((t) => t.path === "CLAUDE.md"));
  assert.ok(!ctx.repoTexts.some((t) => t.path === "pnpm-lock.yaml"));
  assert.deepEqual(g15(ctx), []);
});
