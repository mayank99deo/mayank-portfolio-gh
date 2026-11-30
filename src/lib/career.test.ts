import { test } from "node:test";
import assert from "node:assert/strict";
import { feedYears, tickerLines } from "./career.ts";
import type { FeedEntry } from "./career.ts";
import type { DayKey } from "./graph.ts";
import { copy } from "../../content/site.ts";
import { facts } from "../../content/facts.ts";

const TODAY: DayKey = "2026-11-30";
const years = feedYears(TODAY);
const flat = (): FeedEntry[] => years.flatMap((y) => y.groups.flatMap((g) => g.entries));

test("feed groups 2026 by month, newest first, with Also in 2026 last", () => {
  assert.deepEqual(years.map((y) => y.year), [2026, 2025, 2024, 2023, 2022, "earlier"]);
  const y = years[0];
  assert.deepEqual(y.groups.map((g) => g.heading), [
    "November 2026",
    "October 2026",
    "July 2026",
    "June 2026",
    "May 2026",
    "April 2026",
    "March 2026",
    "February 2026",
    "January 2026",
    "Also in 2026",
  ]);
  assert.deepEqual(y.groups[0].entries.map((e) => [e.dateLabel, e.milestone]), [["1 Nov", true]]);
  assert.equal(y.groups[2].entries[0].dateLabel, "");
  assert.equal(y.groups[9].entries[0].when, "2026");
  assert.deepEqual(years[2].groups.map((g) => g.heading), ["Also in 2024"]);
});

test("each item appears in the feed once", () => {
  const all = flat();
  const texts = all.map((e) => e.text);
  assert.equal(new Set(texts).size, texts.length);
  assert.equal(new Set(all.map((e) => e.id)).size, all.length);
  assert.equal(texts.filter((t) => t.includes("KnowAi")).length, 1);
  assert.equal(texts.filter((t) => t.includes("Vedantu")).length, 1);
  assert.equal(texts.filter((t) => t.includes("Biryani In Cage")).length, 3); // start, end, web app
});

test("Earlier holds the 2015 rounds and 2016–17, newest first", () => {
  const e = years[years.length - 1];
  assert.equal(e.year, "earlier");
  assert.equal(e.groups.length, 1);
  assert.equal(e.groups[0].heading, "Earlier");
  assert.deepEqual(
    e.groups[0].entries.map((x) => x.dateLabel),
    ["2016–17", "27–31 Dec 2015", "30 Nov – 1 Dec 2015", "24 Nov"],
  );
  assert.ok(e.groups[0].entries.every((x) => x.tracks.length === 0)); // no track: wrapped to []
});

test("entries from today's future are left out", () => {
  const early = feedYears("2026-03-10");
  assert.equal(early[0].groups[0].heading, "March 2026");
  assert.equal(early[0].groups[0].entries.length, 1);
});

test("ticker lines are exact", () =>
  assert.deepEqual(tickerLines(), [
    "Pinnacle Infotech › Executive Engineer, Product & R&D (BIM) › Revit + Claude automation · 40–50 man-hours/week",
    "Vedantu › Product & Growth › WhatsApp nudge engine, 20,000+ on-ground users · ₹1 Crore+ in a single month",
    "SAIL › Technical Intern › distribution dashboards · +2–3% efficiency",
    "Biryani In Cage › Operations Lead › ₹8L → ₹22L in 2 years",
    "Kisan Saathi › built end to end › 800+ users · demoed to senior IAS officers",
  ]));

test("ledger rows show the fact value unless big is a prefix of it (R7)", () => {
  for (const [i, r] of copy.numbers.entries()) {
    const v = facts[r.fact].value;
    const big = r.big ?? v; // the displayed big number
    if (r.big === undefined) assert.equal(big, v, `row ${i} ${r.fact}`);
    else assert.ok(v.startsWith(big) && big !== v, `row ${i} ${r.fact}`);
  }
});
