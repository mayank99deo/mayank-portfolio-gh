import { test } from "node:test";
import assert from "node:assert/strict";
import { g3 } from "./g3-capability.ts";
import { makeBundle, makeCtx, makeProject } from "../fixtures/bundle.ts";

const ctxOf = (p: ReturnType<typeof makeProject>) =>
  makeCtx({ content: makeBundle({ projects: [p] }) });
const cap = { confidentiality: "capability-only" as const };

test("g3 rejects private media and issues on capability-only projects", () => {
  const media = makeProject({
    ...cap,
    media: [{ kind: "image", src: "/a.png", alt: "a", public: false }],
  });
  assert.equal(g3(ctxOf(media)).length, 1);
  const issues = makeProject({
    ...cap,
    issues: [{ n: 1, title: "t", state: "open" }],
    commits: [{ date: "2025-01", message: "m" }],
    releases: [{ tag: "v1", name: "v1", date: "2025-01", notes: [] }],
  });
  assert.equal(g3(ctxOf(issues)).length, 3);
});

test("g3 allows only the one approved link", () => {
  const ok = makeProject({
    ...cap,
    links: [{ label: "Site", href: "https://elecbim.vercel.app" }],
  });
  assert.deepEqual(g3(ctxOf(ok)), []);
  const bad = makeProject({
    ...cap,
    links: [{ label: "Site", href: "https://example.com" }],
  });
  assert.equal(g3(ctxOf(bad)).length, 1);
});

test("g3 ignores public projects", () => {
  const p = makeProject({
    links: [{ label: "x", href: "https://example.com" }],
    issues: [{ n: 1, title: "t", state: "open" }],
  });
  assert.deepEqual(g3(ctxOf(p)), []);
});
