import { test } from "node:test";
import assert from "node:assert/strict";
import { caseSheet, sheetFor } from "./sheets.ts";
import type { SheetKey } from "./sheets.ts";
import { FOOTER_NAV, PAGES, TABS, pagePaths, pageFor } from "./routes.ts";

test("sheet numbers follow the nav order", () => {
  const want: [SheetKey, string, string][] = [
    ["overview", "Overview", "1 of 7"],
    ["work", "Work", "2 of 7"],
    ["creator", "Creator", "3 of 7"],
    ["now", "Now", "4 of 7"],
    ["about", "About", "5 of 7"],
    ["resume", "Resume", "6 of 7"],
    ["contact", "Contact", "7 of 7"],
    ["not-found", "Page not found", "404"],
  ];
  for (const [key, title, no] of want)
    assert.deepEqual(sheetFor(key), { title, no }, key);
});

test("one route table feeds the tabs, the footer and the 404", () => {
  assert.deepEqual(pagePaths(), [
    "/",
    "/work",
    "/creator",
    "/now",
    "/about",
    "/resume",
    "/contact",
  ]);
  assert.deepEqual(
    TABS.map((k) => pageFor(k).label),
    ["Overview", "Work", "Creator", "Now", "About"],
  );
  assert.deepEqual(
    FOOTER_NAV.map((k) => pageFor(k).label),
    ["Work", "Creator", "About", "Now", "Resume", "Say hi"],
  );
  assert.equal(pageFor("contact").title, "Contact");
  assert.equal(new Set(PAGES.map((p) => p.key)).size, PAGES.length);
});

test("case-study sheets read 2.n after their order", () =>
  assert.deepEqual(caseSheet("kisan-saathi", 1), {
    title: "kisan-saathi",
    no: "2.1",
  }));
