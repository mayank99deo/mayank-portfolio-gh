// "What I had running in 2026": the career graph (riz-frontend §3.1; design v3 §3.4, §5.10, §6.2). One square per
// day, coloured by the resistor code for how many things were running that day (black 0 to yellow 4+). Each cell
// carries its level for all four views (data-l, and data-lb/-la/-lc for Build, Automate and Create); CSS picks the one
// html[data-track] names, so a shared ?track= link paints right with no JS. Launch days are circled in pencil, and the
// launches with a note get a pencil annotation (hidden under 768 px).
//
// The grid is a real table (role="grid", 54 weeks × 7 days) laid out as a CSS grid whose rows are display: contents,
// so its geometry is fixed in em and never measured. Only today's cell is a tab stop; the graph island moves focus
// with the arrow keys and shows one shared paper tooltip. The list view is the grid's text alternative: every span
// the graph counts, with the years it touches, plus the school entries that "Earlier" shows instead of a grid.
//
// Years: the buttons need JS. The selected year sits on this section (and the feed's) as data-year, and the <style>
// below hides every [data-y] item of another year, but only under html[data-js]: without JS, the list and every feed
// year stay visible, and the grid shows the newest year.
import type { CSSProperties } from "react";
import { graphItems, graphMilestones, listRows } from "@/lib/career";
import {
  cellLabel,
  graphTitle,
  monthNames,
  monthStarts,
  yearCells,
} from "@/lib/graph";
import type { Cell, DayKey } from "@/lib/graph";
import { GraphBehaviour } from "@/components/islands/graph-behaviour";
import { Keynote, NoteSlip } from "./keynote";
import { ResistorLegend } from "./resistor-legend";

type Year = number | "earlier";

const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const SHOWN_DAYS = new Set([1, 3, 5]); // Mon, Wed, Fri

/** One rule: under JS, an item of another year than the section's data-year is not shown. */
export function yearStyle(years: Year[]): string {
  return `${years
    .map(
      (y) => `html[data-js] [data-year="${y}"] [data-y]:not([data-y~="${y}"])`,
    )
    .join(",")}{display:none}`;
}

const glyphs = (tracks: string[]) =>
  tracks.map((t) => <i key={t} className={`g g-${t}`} aria-hidden="true" />);

function Grid({ year, today }: { year: number; today: DayKey }) {
  const ms = graphMilestones();
  const cells = yearCells(year, graphItems(today), ms, today);
  const starts = monthStarts(year);
  const tracksOn = (day: string) =>
    ms
      .filter((m) => m.day === day)
      .flatMap((m) => m.tracks)
      .join(" ");
  const live = cells.filter((c) => c.day);
  const stop = (live.find((c) => c.today) ?? live[live.length - 1])?.day;
  const byRow: Cell[][] = Array.from({ length: 7 }, () => []);
  for (const c of cells) byRow[c.row].push(c);
  return (
    <table
      id="cg"
      className="cg"
      role="grid"
      aria-readonly="true"
      aria-labelledby="cg-title"
      aria-describedby="cg-how"
    >
      <thead>
        <tr role="row">
          <td />
          {starts.map((s, m) => {
            const span = (starts[m + 1] ?? 54) - s;
            return (
              <th
                key={m}
                role="columnheader"
                scope="col"
                colSpan={span}
                aria-label={monthNames[m]}
                style={{ gridColumn: `span ${span}` }}
              >
                {monthNames[m].slice(0, 3)}
              </th>
            );
          })}
        </tr>
      </thead>
      <tbody>
        {byRow.map((row, r) => (
          <tr key={r} role="row">
            <th role="rowheader" scope="row" aria-label={WEEKDAYS[r]}>
              {SHOWN_DAYS.has(r) ? WEEKDAYS[r].slice(0, 3) : null}
            </th>
            {row.map((c) =>
              c.day ? (
                <td
                  key={c.col}
                  role="gridcell"
                  tabIndex={c.day === stop ? 0 : -1}
                  aria-label={cellLabel(c)}
                  aria-current={c.today ? "date" : undefined}
                  data-l={c.levels.all}
                  data-lb={c.levels.build}
                  data-la={c.levels.automate}
                  data-lc={c.levels.create}
                  data-m={c.milestone ? tracksOn(c.day) : undefined}
                />
              ) : (
                <td key={c.col} role="gridcell" />
              ),
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Pencil notes for the launches that have one, placed on their day's column and row (hidden under 768 px). */
function Annotations({ years }: { years: Year[] }) {
  const notes = graphMilestones().flatMap((m) => {
    const y = Number(m.day.slice(0, 4));
    if (!m.note || !years.includes(y)) return [];
    const c = yearCells(y, [], [], m.day).find((x) => x.day === m.day);
    return c ? [{ ...m, y, col: c.col, row: c.row }] : [];
  });
  return notes.map((n) => (
    <div
      key={n.day}
      className={`cg-anno${n.row >= 4 ? " below" : ""}${n.col < 10 ? " flip" : ""}`}
      style={{ "--col": n.col, "--row": n.row } as CSSProperties}
      data-y={n.y}
      data-t={n.tracks.join(" ")}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 44 40"
        width="44"
        height="40"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        focusable="false"
      >
        <path d="M3,5.5C17,4.5,31,10,39.6,36.5" />
        <path d="M34.2,31.6L39.8,37.4L42.4,29.8" />
      </svg>
      <span>{n.note}</span>
    </div>
  ));
}

function List({ today }: { today: DayKey }) {
  return (
    <table id="cg-list" className="cg-list" aria-labelledby="cg-title">
      <thead>
        <tr>
          <th scope="col">What</th>
          <th scope="col">When</th>
        </tr>
      </thead>
      <tbody>
        {listRows(today).map((r) => (
          <tr
            key={r.id}
            data-y={r.years.join(" ")}
            data-t={r.tracks.join(" ") || undefined}
          >
            <td>
              {glyphs(r.tracks)}
              {r.text}
            </td>
            <td>{r.when}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function CareerGraph({ today, years }: { today: DayKey; years: Year[] }) {
  const year = years[0] as number;
  const first = years.filter((y) => y !== "earlier").at(-1) as number;
  return (
    <section
      id="graph"
      className="cg-sec"
      aria-labelledby="cg-h"
      data-year={year}
      data-js-stop="graph"
    >
      {/* first in the section, so no year's items are ever painted before it hides them */}
      <style>{yearStyle(years)}</style>
      <h2 id="cg-h" className="sec-h cg-h">
        <span id="cg-title" data-js-cg-title>
          {graphTitle(year, first)}
        </span>
        <Keynote anchorId="graph" n={3} />
      </h2>
      <NoteSlip anchorId="graph" />
      <p id="cg-how" className="vh">
        One square per day. The arrow keys move between days.
      </p>
      <p className="vh" role="status" data-js-cg-status />
      <div className="cg-row">
        <div className="cg-main" data-js-cg-main>
          <a className="cg-skip" href="#feed">
            Skip to Month by month
          </a>
          <div className="cg-scroll" data-js-cg-scroll>
            <div className="cg-canvas">
              <Grid year={year} today={today} />
              <Annotations years={years} />
            </div>
          </div>
          <List today={today} />
          <div className="cg-legend">
            <ResistorLegend />
            <span className="cg-ms-key">
              <i aria-hidden="true" />a launch day
            </span>
            <button
              type="button"
              className="cg-listbtn"
              data-js-cg-list
              aria-controls="cg-list"
            >
              View as list
            </button>
          </div>
        </div>
        <div className="cg-years" role="group" aria-label="Year">
          {years.map((y) => (
            <button
              key={y}
              type="button"
              data-js-year={y}
              aria-pressed={y === year}
            >
              {y === "earlier" ? "Earlier" : y}
            </button>
          ))}
        </div>
      </div>
      <div id="cg-tip" className="cg-tip" popover="manual" aria-hidden="true">
        <b />
        <span />
      </div>
      <GraphBehaviour
        items={graphItems(today)}
        milestones={graphMilestones()}
        years={years}
        today={today}
      />
    </section>
  );
}
