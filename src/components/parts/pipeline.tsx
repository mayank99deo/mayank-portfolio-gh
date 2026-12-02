// A workflow drawn as a run graph, the way a repo's Actions tab draws one, in plain words. Jobs sit on a fixed CSS
// grid (--c, --r) placed by pipelineLayout; the connectors are one decorative SVG computed from the same grid (a cell
// is 100 units wide and ROW tall, so the lines land on the cells whatever the width). The DOM is in run order, so a
// reader hears step 1, then 2. Each job opens (native <details>) to its steps, the plain-English log, and its tool.
// Below a 560 px container the graph turns to run top to bottom. No durations, counts or run numbers: none are real.
import type { CSSProperties } from "react";
import { Octicon } from "@/components/shell/icons";
import type { OcticonName } from "@/components/shell/icons";
import { pipelineLayout } from "@/lib/pipeline";
import type { Workflow } from "../../../content/schema";

/** Height of one grid cell in px; the CSS reads the same number as --row-h. */
const ROW = 72;
const CELL = 100;

const STATUS = {
  success: { text: "Success", icon: "check-circle" },
  "in-progress": { text: "In progress", icon: null },
  queued: { text: "Queued", icon: "circle" },
} as const satisfies Record<
  Workflow["status"],
  { text: string; icon: OcticonName | null }
>;

/** In progress is a circle with its right half filled: Octicons has no such glyph. */
function HalfCircle() {
  return (
    <svg
      className="ico"
      viewBox="0 0 16 16"
      width="16"
      height="16"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M8 0a8 8 0 1 1 0 16A8 8 0 0 1 8 0ZM1.5 8a6.5 6.5 0 1 0 13 0 6.5 6.5 0 0 0-13 0Z" />
      <path d="M8 3.5a4.5 4.5 0 0 1 0 9Z" />
    </svg>
  );
}

function StatusIcon({ status }: { status: Workflow["status"] }) {
  const icon = STATUS[status].icon;
  return icon ? <Octicon name={icon} /> : <HalfCircle />;
}

/** Decimal coordinates are rounded, and every pair is comma-separated, so no run of numbers reads as a phone number. */
const n = (v: number) => Math.round(v * 10) / 10;

export function Pipeline({ workflow }: { workflow: Workflow }) {
  const layout = pipelineLayout(workflow.jobs);
  const jobs = new Map(workflow.jobs.map((j) => [j.id, j]));
  const at = new Map(layout.nodes.map((nd) => [nd.id, nd]));
  // Run order: by column, then row. A job's column is one past its deepest dependency, so this is a valid order.
  const ordered = [...layout.nodes].sort((a, b) => a.col - b.col || a.row - b.row);
  const stepOf = new Map(ordered.map((nd, i) => [nd.id, i + 1]));

  const edge = (vertical: boolean) =>
    layout.edges
      .map((e) => {
        const a = at.get(e.from)!;
        const b = at.get(e.to)!;
        // Horizontal: columns run left to right, rows stack. Vertical swaps the two axes.
        const pt = (nd: { col: number; row: number }) =>
          vertical
            ? { x: (nd.row + 0.5) * CELL, y: (nd.col + 0.5) * ROW }
            : { x: (nd.col + 0.5) * CELL, y: (nd.row + 0.5) * ROW };
        const p = pt(a);
        const q = pt(b);
        const mid = vertical ? (p.y + q.y) / 2 : (p.x + q.x) / 2;
        const d = vertical
          ? `M${n(p.x)},${n(p.y)}C${n(p.x)},${n(mid)},${n(q.x)},${n(mid)},${n(q.x)},${n(q.y)}`
          : `M${n(p.x)},${n(p.y)}C${n(mid)},${n(p.y)},${n(mid)},${n(q.y)},${n(q.x)},${n(q.y)}`;
        return <path key={`${e.from}-${e.to}`} d={d} />;
      });

  const box = (vertical: boolean) =>
    vertical
      ? `0,0,${layout.rows * CELL},${layout.cols * ROW}`
      : `0,0,${layout.cols * CELL},${layout.rows * ROW}`;

  return (
    <figure className="pl" data-status={workflow.status}>
      <figcaption className="pl-head">
        <span className="pl-file">
          <Octicon name="workflow" />
          {workflow.file}
        </span>
        <span className="pl-status">
          <StatusIcon status={workflow.status} />
          {STATUS[workflow.status].text}
        </span>
        <span className="pl-on">Runs when {workflow.on}</span>
      </figcaption>
      <div className="pl-graph">
        <svg
          className="pl-lines pl-h"
          viewBox={box(false)}
          preserveAspectRatio="none"
          aria-hidden="true"
          focusable="false"
        >
          {edge(false)}
        </svg>
        <svg
          className="pl-lines pl-v"
          viewBox={box(true)}
          preserveAspectRatio="none"
          aria-hidden="true"
          focusable="false"
        >
          {edge(true)}
        </svg>
        <ol
          className="pl-jobs"
          style={
            {
              "--cols": layout.cols,
              "--rows": layout.rows,
            } as CSSProperties
          }
        >
          {ordered.map((nd) => {
            const job = jobs.get(nd.id)!;
            const needs = (job.needs ?? []).map((id) => jobs.get(id)!.name);
            const late = nd.col > 0 && nd.col * 2 >= layout.cols;
            return (
              <li
                key={job.id}
                className="pl-job"
                data-late={late ? "" : undefined}
                style={
                  { "--c": nd.col, "--r": nd.row } as CSSProperties
                }
              >
                <details>
                  <summary>
                    <StatusIcon status={workflow.status} />
                    <span className="pl-name">{job.name}</span>
                    <span className="vh">
                      Step {stepOf.get(job.id)} of {ordered.length}.{" "}
                      {needs.length
                        ? `Runs after ${needs.join(", ")}.`
                        : "Starts the run."}
                    </span>
                  </summary>
                  <div className="pl-body">
                    <ul className="pl-steps">
                      {job.steps.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                    {job.tool ? <span className="pl-tool">{job.tool}</span> : null}
                  </div>
                </details>
              </li>
            );
          })}
        </ol>
      </div>
    </figure>
  );
}
