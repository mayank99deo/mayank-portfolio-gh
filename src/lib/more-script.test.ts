import { test } from "node:test";
import assert from "node:assert/strict";
import { MORE_SCRIPT } from "./more-script.ts";

/** Runs the script with a fake document whose current script follows a <details>. */
function run(phone: boolean, matchMedia: unknown = (q: string) => ({ matches: phone && q.includes("max-width: 768px") })) {
  const details = { open: true };
  const doc = { currentScript: { previousElementSibling: details } };
  new Function("document", "matchMedia", MORE_SCRIPT)(doc, matchMedia);
  return details.open;
}

test("More about me is closed under 768 px, before paint", () => {
  assert.equal(run(true), false);
});

test("More about me stays open on wider screens", () => {
  assert.equal(run(false), true);
});

test("a missing matchMedia leaves it open and never throws", () => {
  assert.equal(run(true, null), true);
});

test("the script is a constant with no request input (Plan 5 hashes it for the CSP)", () => {
  assert.equal(typeof MORE_SCRIPT, "string");
  assert.ok(!/\$\{|location|cookie|storage/.test(MORE_SCRIPT));
});
