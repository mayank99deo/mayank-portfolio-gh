import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cellLabel, dayRange, forTrack, graphTitle, istToday, monthStarts, yearCells } from "./graph.ts";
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
  // the employer first, the rest framed as side work
  assert.equal(
    cellLabel(at("2026-11-15")),
    "Sunday 15 November 2026. 4 things running: Pinnacle Infotech, plus on the side: KnowAi, D-Human, U-Cut",
  );
  // the employer alone, or side work alone, reads as before
  assert.equal(cellLabel(at("2026-08-15")), "Saturday 15 August 2026. 1 thing running: Pinnacle Infotech");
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

test("month headers start on the week that holds the 1st", () => {
  // 2026: Jan 1 is a Thursday, Feb 1 a Sunday (column 5), Dec 1 a Tuesday (column 48)
  assert.deepEqual(monthStarts(2026), [0, 5, 9, 13, 17, 22, 26, 30, 35, 39, 44, 48]);
  for (const y of [2022, 2023, 2024, 2025, 2026]) {
    const s = monthStarts(y);
    const cs = yearCells(y, [], [], "2099-12-31");
    s.forEach((col, m) => {
      const first = cs.find((c) => c.day === `${y}-${String(m + 1).padStart(2, "0")}-01`);
      assert.equal(first?.col, col, `${y}-${m + 1}`);
    });
    assert.ok(s.every((c, i) => i === 0 || c - s[i - 1] >= 4), `${y}: every month is at least 4 weeks wide`);
    assert.ok(54 - s[11] >= 4, `${y}: December fits`);
  }
});

test("a track keeps only its own items and launches, so the label states what the colour shows", () => {
  const [items, ms] = forTrack(graphItems(TODAY), graphMilestones(), "create");
  const c = yearCells(2026, items, ms, TODAY).find((x) => x.day === "2026-11-15");
  assert.ok(c);
  assert.equal(cellLabel(c), "Sunday 15 November 2026. 2 things running: KnowAi, U-Cut");
  assert.equal(c.levels.all, at("2026-11-15").levels.create);
  // a launch on another track is not marked under this one
  const may = yearCells(2026, items, ms, TODAY).find((x) => x.day === "2026-05-22");
  assert.equal(may?.milestone, undefined);
  const [all, allMs] = forTrack(graphItems(TODAY), graphMilestones(), "all");
  assert.equal(all.length, graphItems(TODAY).length);
  assert.equal(allMs.length, graphMilestones().length);
});

test("the graph's heading names the year, or what came before the first one", () => {
  assert.equal(graphTitle(2026, 2022), "What I had running in 2026");
  assert.equal(graphTitle("earlier", 2022), "Before 2022");
});
