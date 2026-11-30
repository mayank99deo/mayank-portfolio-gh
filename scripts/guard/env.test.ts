import { test } from "node:test";
import assert from "node:assert/strict";
import { loadTerms, GuardConfigError, guardEnv } from "./env.ts";
import { reportMode } from "./terms.ts";
import { publicEverywhere } from "./terms.public.ts";

const base = {
  GUARD_TERMS_SCOPED: "Zor-Blax, plum quat",
  GUARD_TERMS_EVERYWHERE: "vrintok",
};

test("loadTerms fails closed", () => {
  assert.throws(() => loadTerms({}), GuardConfigError);
  assert.throws(() => loadTerms({}), /GUARD_TERMS_SCOPED is not set/);
  assert.throws(
    () => loadTerms({ GUARD_TERMS_SCOPED: " , ", GUARD_TERMS_EVERYWHERE: "x" }),
    GuardConfigError,
  );
  assert.throws(
    () => loadTerms({ GUARD_TERMS_SCOPED: "x" }),
    /GUARD_TERMS_EVERYWHERE is not set/,
  );
});

test("loadTerms parses, lowercases and adds the public lists", () => {
  const t = loadTerms(base);
  assert.deepEqual(t.scoped, ["zor-blax", "plum quat"]);
  assert.deepEqual(t.everywhere, ["vrintok"]);
  assert.deepEqual(t.employer, []);
  assert.deepEqual(t.scopedCodeAllow, []);
  assert.deepEqual(t.publicEverywhere, publicEverywhere);
});

test("loadTerms rejects quotes and line breaks, naming the entry number only", () => {
  const bad = [
    'zorblax,"plum quat"',
    "zorblax,plum 'quat'",
    "zorblax,plum\nquat",
    "zorblax,\u201Cplum\u201D",
  ];
  for (const value of bad) {
    assert.throws(
      () => loadTerms({ ...base, GUARD_TERMS_SCOPED: value }),
      (e: Error) =>
        e instanceof GuardConfigError &&
        /GUARD_TERMS_SCOPED/.test(e.message) &&
        !e.message.includes("plum") &&
        !e.message.includes("zorblax"),
      value,
    );
  }
  assert.throws(
    () => loadTerms({ ...base, GUARD_SCOPED_CODE_ALLOW: 'use "zor-blax"' }),
    /GUARD_SCOPED_CODE_ALLOW entry #1/,
  );
});

test("the allow list is optional, parsed like the others, and refuses a bare listed term", () => {
  const t = loadTerms({
    ...base,
    GUARD_SCOPED_CODE_ALLOW: "Use Zor-Blax, zor-blax-side",
  });
  assert.deepEqual(t.scopedCodeAllow, ["use zor-blax", "zor-blax-side"]);
  for (const bare of ["zorblax", "zor blaxes", "vrintok"])
    assert.throws(
      () =>
        loadTerms({
          ...base,
          GUARD_SCOPED_CODE_ALLOW: `use zor-blax, ${bare}`,
        }),
      (e: Error) =>
        /GUARD_SCOPED_CODE_ALLOW entry #2 is only a listed term/.test(
          e.message,
        ) && !e.message.includes(bare),
      bare,
    );
});

test("loadTerms requires the employer list at launch", () => {
  assert.throws(
    () => loadTerms({ ...base, GUARD_LAUNCH: "1" }),
    /GUARD_TERMS_EMPLOYER is not set/,
  );
  assert.throws(
    () => loadTerms({ ...base, VERCEL_ENV: "production" }),
    GuardConfigError,
  );
  assert.deepEqual(
    loadTerms({
      ...base,
      GUARD_LAUNCH: "1",
      GUARD_TERMS_EMPLOYER: "skreeb",
    }).employer,
    ["skreeb"],
  );
});

test("GUARD_ALLOW_MISSING_TERMS=1 permits missing lists", () => {
  const t = loadTerms({ GUARD_ALLOW_MISSING_TERMS: "1" });
  assert.deepEqual(t.scoped, []);
});

test("guardEnv reads VERCEL_ENV, default development", () => {
  assert.equal(guardEnv({}), "development");
  assert.equal(guardEnv({ VERCEL_ENV: "preview" }), "preview");
  assert.equal(guardEnv({ VERCEL_ENV: "production" }), "production");
  assert.equal(guardEnv({ VERCEL_ENV: "weird" }), "development");
});

test("GUARD_ALLOW_MISSING_TERMS=1 is refused in production and at launch", () => {
  assert.throws(
    () =>
      loadTerms({ GUARD_ALLOW_MISSING_TERMS: "1", VERCEL_ENV: "production" }),
    GuardConfigError,
  );
  assert.throws(
    () => loadTerms({ GUARD_ALLOW_MISSING_TERMS: "1", GUARD_LAUNCH: "1" }),
    GuardConfigError,
  );
});

test("the production error does not advertise the skip flag", () => {
  assert.throws(
    () => loadTerms({ VERCEL_ENV: "production" }),
    (e: Error) => !e.message.includes("GUARD_ALLOW_MISSING_TERMS"),
  );
});

test("GitHub Actions forces index mode", () => {
  assert.equal(
    reportMode({ GITHUB_ACTIONS: "true", GUARD_REPORT: "mask" }),
    "index",
  );
  assert.equal(reportMode({ GUARD_REPORT: "index" }), "index");
  assert.equal(reportMode({}), "mask");
  assert.equal(reportMode({ GITHUB_ACTIONS: "false" }), "mask");
});
