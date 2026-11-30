import { test } from "node:test";
import assert from "node:assert/strict";
import { g5, claimTokens } from "./g5-numbers.ts";
import { makeBundle, makeCtx, makeProject } from "../fixtures/bundle.ts";

function textCtx(text: string) {
  return makeCtx({
    content: makeBundle({ projects: [makeProject({ oneLiner: text })] }),
  });
}

test("g5 normalises formats and allows non-claims", () => {
  for (const ok of [
    "800+ users",
    "100k+ views",
    "20000+ leads",
    "40-50 man-hours",
    "₹8L → ₹22L",
    "95.4%",
    "Revit 2026",
    "LOD 300",
    "Nova-2",
    "25–55 s",
    "issue #4",
    "96th percentile",
    "7.12",
  ])
    assert.deepEqual(g5(textCtx(ok)), [], ok);
  assert.equal(g5(textCtx("3 hours saved every day")).length, 1);
  assert.equal(g5(textCtx("900+ users")).length, 1);
});

test("g5 checks MDX and reports only the claim token", () => {
  const v = g5(
    makeCtx({ mdx: { x: "We saved 3 hours daily, a long sentence." } }),
  );
  assert.equal(v.length, 1);
  assert.equal(v[0].detail, "3 hours");
  assert.equal(v[0].file, "content/case-studies/x.mdx");
});

test("claimTokens normalises dashes, commas and case", () => {
  assert.deepEqual(claimTokens("+2–3% and 8,000+ and 100k+"), [
    "2-3%",
    "8000+",
    "100K+",
  ]);
});

test("g5 allows an optional space before every unit", () => {
  assert.deepEqual(claimTokens("90 % and +5 % and 800 + and 8 L and ₹ 8L"), [
    "90%",
    "5%",
    "800+",
    "8L",
    "₹8L",
  ]);
  assert.equal(g5(textCtx("90 %")).length, 1);
  assert.equal(g5(textCtx("800 +")).length, 0);
  assert.equal(g5(textCtx("8 L")).length, 0);
  assert.equal(g5(textCtx("₹ 8L → ₹22 L")).length, 0);
});

test("g5 catches M, B, crore, lakh, multiplier and percent claims", () => {
  for (const bad of [
    "1.5M users",
    "10M+",
    "2x faster",
    "2 x faster",
    "9× quicker",
    "50 percent",
    "₹1.2 crore",
    "3 Cr",
    "4 lakh",
    "4 lakhs",
    "₹3 crores",
    "2B",
  ])
    assert.equal(g5(textCtx(bad)).length, 1, bad);
  assert.deepEqual(g5(textCtx("5 m wide, 3 cross, a box")), []);
});

test("g5 rupee amounts must equal a rupee fact token", () => {
  assert.equal(g5(textCtx("₹60")).length, 1);
  assert.equal(g5(textCtx("₹98")).length, 1);
  assert.deepEqual(g5(textCtx("₹8L → ₹22L")), []);
});

test("g5 percentile claims must match a fact", () => {
  assert.deepEqual(g5(textCtx("96th percentile")), []);
  assert.equal(g5(textCtx("99th percentile")).length, 1);
});

test("g5 accepts fact formats through the rule", () => {
  assert.deepEqual(g5(textCtx("+2–3% and 40−50 man-hours")), []);
});

test("g5 accepts the Vedantu fact formats in text", () => {
  for (const ok of [
    "₹1 Crore+",
    "₹50 lakhs+",
    "50 days",
    "~30 minutes",
    "under 1 minute",
    "₹50 lakhs+ in 50 days, and ~30 minutes down to under 1 minute",
  ])
    assert.deepEqual(g5(textCtx(ok)), [], ok);
  assert.deepEqual(claimTokens("₹1 Crore+ and ₹50 lakhs+ in 50 days"), [
    "₹1Cr+",
    "₹50L+",
    "50 days",
  ]);
  assert.deepEqual(claimTokens("~30 minutes to under 1 minute, 2 mins"), [
    "30 min",
    "1 min",
    "2 min",
  ]);
});

test("g5 rejects time and rupee claims that no fact carries", () => {
  for (const bad of [
    "₹2 Crore+",
    "₹40 lakhs+",
    "45 days",
    "~20 minutes",
    "under 2 minutes",
  ])
    assert.equal(g5(textCtx(bad)).length, 1, bad);
});
