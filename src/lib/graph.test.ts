import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cellLabel, dayRange, istToday, yearCells } from "./graph.ts";
import type { Cell, DayKey } from "./graph.ts";
import { graphItems, graphMilestones, graphYears } from "./career.ts";

const TODAY: DayKey = "2026-11-30";
const cells = (year = 2026): Cell[] => yearCells(year, graphItems(TODAY), graphMilestones(), TODAY);
const at = (day: DayKey, year = Number(day.slice(0, 4))): Cell => {
  const c = cells(year).find((x) => x.day === day);
  assert.ok(c, `no cell for ${day}`);
  return c;
};

test("levels follow what was running in 2026", () => {
  const want: [DayKey, number][] = [
    ["2026-01-15", 1],
    ["2026-03-15", 2],
    ["2026-04-15", 3],
    ["2026-05-15", 1],
    ["2026-06-15", 2],
    ["2026-08-15", 1],
    ["2026-10-15", 3],
    ["2026-11-15", 4],
  ];
  for (const [d, n] of want) assert.equal(at(d).levels.all, n, d);
});

test("a project linked from experience counts once", () =>
  assert.deepEqual(at("2026-08-15").running, ["Pinnacle Infotech"]));

test("education and year-only items never count", () => {
  const c = at("2024-06-15");
  assert.equal(c.levels.all, 1);
  assert.deepEqual(c.running, ["Biryani In Cage"]);
});

test("a track counts only its own items", () => {
  const l = at("2026-11-15").levels;
  assert.equal(l.build, 3);
  assert.equal(l.automate, 1);
  assert.equal(l.create, 2);
});

test("the grid is 54 by 7 and days after today are empty", () => {
  const cs = cells();
  assert.equal(cs.length, 378);
  assert.deepEqual([cs[0].col, cs[0].row, cs[7].col, cs[7].row], [0, 0, 1, 0]);
  assert.equal(cs.some((c) => c.day === "2026-12-01"), false);
  assert.equal(cs.filter((c) => c.today).length, 1);
  assert.equal(cs.find((c) => c.today)?.day, TODAY);
  // Jan 1 2026 is a Thursday: Sunday-first rows put it at row 4 of column 0.
  assert.equal(cs[4].day, "2026-01-01");
  assert.equal(cs[0].day, null);
  for (const c of cs.filter((x) => x.day === null)) {
    assert.deepEqual(c.running, []);
    assert.equal(c.levels.all, 0);
  }
});

test("labels name the day, the milestone and what was running", () => {
  assert.equal(
    cellLabel(at("2026-05-22")),
    "Friday 22 May 2026, Kisan Saathi launch event. 1 thing running: Vedantu",
  );
  assert.equal(cellLabel(at("2025-12-15")), "Monday 15 December 2025. Nothing running.");
  assert.match(cellLabel(at("2026-11-15")), /4 things running: /);
});

test("day keys ignore the machine time zone", () => {
  const was = process.env.TZ;
  try {
    process.env.TZ = "America/Los_Angeles";
    const la = cells();
    process.env.TZ = "Asia/Kolkata";
    const ist = cells();
    assert.deepEqual(la, ist);
  } finally {
    if (was === undefined) delete process.env.TZ;
    else process.env.TZ = was;
  }
  assert.equal(istToday(new Date("2026-11-30T20:00:00Z")), "2026-12-01");
  assert.equal(istToday(new Date("2026-11-30T18:29:59Z")), "2026-11-30");
});

test("graph.ts uses no local-time Date methods", () => {
  const src = readFileSync(new URL("./graph.ts", import.meta.url), "utf8");
  assert.doesNotMatch(src, /\.set(?!UTC)(Date|Month|FullYear|Hours|Minutes|Seconds|Milliseconds)\(/);
  assert.doesNotMatch(src, /\.get(?!UTC)(Date|Day|Month|FullYear|Hours|Minutes|Seconds|Milliseconds)\(/);
  assert.doesNotMatch(src, /new Date\((?!Date\.UTC)[^()]*,/); // new Date(y, m, d) reads local time
  assert.doesNotMatch(src, /toLocale|Intl\./);
});

test("dayRange widens months, keeps days and drops year-only", () => {
  assert.deepEqual(dayRange("2026-02", "2026-06", TODAY), { from: "2026-02-01", to: "2026-06-30" });
  assert.deepEqual(dayRange("2024-02", "2024-02", TODAY), { from: "2024-02-01", to: "2024-02-29" });
  assert.deepEqual(dayRange("2026-10", "present", TODAY), { from: "2026-10-01", to: TODAY });
  assert.deepEqual(dayRange("2026-11-01", undefined, TODAY), { from: "2026-11-01", to: TODAY });
  assert.deepEqual(dayRange("2026-05-22", "2026-05-23", TODAY), { from: "2026-05-22", to: "2026-05-23" });
  assert.equal(dayRange("2024", "2024", TODAY), null);
});

test("milestones are day-precision only and tracks are always an array", () => {
  const ms = graphMilestones();
  assert.deepEqual(
    ms.filter((m) => m.day >= "2026").map((m) => [m.day, m.tracks]),
    [
      ["2026-05-22", ["build"]],
      ["2026-11-01", ["create"]],
    ],
  );
  assert.equal(ms.some((m) => m.title.includes("BIT Mesra's DD Robocon")), false);
  for (const m of ms) assert.ok(Array.isArray(m.tracks));
  assert.deepEqual(ms.find((m) => m.day === "2015-11-24")?.tracks, []);
  assert.equal(ms.find((m) => m.day === "2026-05-22")?.note, "Kisan Saathi launch");
});

test("graph years run from today's year to the first span", () => {
  assert.deepEqual(graphYears(TODAY), [2026, 2025, 2024, 2023, 2022]);
});
