import { test } from "node:test";
import assert from "node:assert/strict";
import {
  normalize,
  compileTerms,
  mask,
  compileRedactor,
  compileBlanker,
} from "./terms.ts";

test("normalize folds case and the minus and non-breaking hyphen", () => {
  assert.equal(normalize("Zor‑Blax"), "zor-blax");
  assert.equal(normalize("A−B"), "a-b");
});

test("normalize folds every Unicode dash punctuation code point", () => {
  let count = 0;
  for (let cp = 0; cp <= 0x10ffff; cp++) {
    if (cp >= 0xd800 && cp <= 0xdfff) continue;
    const ch = String.fromCodePoint(cp);
    if (!/\p{Pd}/u.test(ch)) continue;
    count++;
    assert.equal(normalize(`a${ch}b`), "a-b", `U+${cp.toString(16)}`);
  }
  assert.ok(count >= 20);
});

test("normalize deletes invisible characters and collapses whitespace", () => {
  assert.equal(normalize("zor​blax"), "zorblax");
  assert.equal(normalize("zor­blax"), "zorblax");
  assert.equal(normalize("a⁠b﻿c‌d‍e"), "abcde");
  assert.equal(normalize("a \n\t  b"), "a b");
});

test("matcher handles variants, inflections and boundaries", () => {
  const m = compileTerms(["dw-ix"]);
  for (const s of [
    "dw-ix",
    "dw ix",
    "dwix",
    "DW‑IX",
    "dwixes",
    "dwixed",
    "dwixing",
  ])
    assert.deepEqual(m(s), ["dw-ix"], s);
  assert.deepEqual(m("dwixorvel"), []);
  assert.deepEqual(m("a dwix."), ["dw-ix"]);
});

test("matcher sees through newlines, tabs, double spaces and invisible characters", () => {
  const m = compileTerms(["plum quat"]);
  for (const s of [
    "plum\nquat",
    "plum\tquat",
    "plum  quat",
    "plum \n quat",
    "pl​um quat",
    "plum qu­at",
    "plum-quat",
    "plumquat",
  ])
    assert.deepEqual(m(s), ["plum quat"], JSON.stringify(s));
});

test("matcher handles terms ending in e", () => {
  const m = compileTerms(["zorblate"]);
  for (const s of ["zorblate", "zorblated", "zorblates", "zorblating"])
    assert.equal(m(s).length, 1, s);
});

test("matcher handles consonant+y stems", () => {
  const m = compileTerms(["zorbly"]);
  for (const s of ["zorbly", "zorblies", "zorblied", "Zorblies."])
    assert.equal(m(s).length, 1, s);
  assert.deepEqual(compileTerms(["zorbay"])("zorbaies"), []);
});

test("mask hides the middle, and short terms fully", () => {
  assert.equal(mask("zorblax"), "z•••••x");
  assert.equal(mask("zq"), "••••");
  assert.equal(mask("zorb"), "••••");
  assert.equal(mask("zorbl"), "z•••l");
  assert.ok(!mask("plum quat").includes("lum"));
});

test("redactor masks hits and leaves other text alone", () => {
  const r = compileRedactor(["zorblax"]);
  assert.equal(r("a/Zorblax-notes.md"), "a/z•••••x-notes.md");
  assert.equal(r("a/plain.md"), "a/plain.md");
});

test("compileBlanker blanks phrases with the same folding and leaves other text untouched", () => {
  const blank = compileBlanker(["zor-blax side", "use plum quat"]);
  assert.equal(blank("keep this"), "keep this");
  const out = blank("A ZOR\u2013BLAX SIDE note, then Use Plum-Quat.");
  assert.deepEqual(compileTerms(["zor-blax", "plum quat"])(out), []);
  assert.ok(out.includes("note"));
  assert.equal(compileBlanker([])("Zor-Blax"), "Zor-Blax");
});
