import { redactorFor } from "./scan.ts";
import { CURRENT_FROM } from "../current.ts";
import type { SourceContext, SourceRule, Violation } from "../types.ts";

const WHEN = /^\d{4}(-\d{2}(-\d{2})?)?$/;

/** Year-only counts as December; a day counts as its month. */
function month(when: string): string {
  return when.length === 4 ? `${when}-12` : when.slice(0, 7);
}

export const g6: SourceRule = (ctx: SourceContext): Violation[] => {
  const redact = redactorFor(ctx.terms);
  const out: Violation[] = [];
  const fail = (file: string, path: string, detail: string) =>
    out.push({ rule: "G6", level: "fail", file, path: redact(path), detail });

  const when = (file: string, path: string, v: string | undefined) => {
    if (v === undefined || v === "present") return;
    if (!WHEN.test(v))
      fail(file, path, "date is not YYYY, YYYY-MM or YYYY-MM-DD");
  };
  const past = (
    file: string,
    path: string,
    framing: string,
    end: string | undefined,
  ) => {
    if (framing !== "past-role" && framing !== "past-venture") return;
    if (end === undefined) fail(file, path, "past item has no end date");
    else if (end === "present")
      fail(file, path, "past item is still marked present");
    else if (WHEN.test(end) && month(end) >= CURRENT_FROM)
      fail(file, path, `past item ends on or after ${CURRENT_FROM}`);
  };

  const c = ctx.content;
  c.projects.forEach((p, i) => {
    const f = "content/projects.ts";
    if (p.dates) {
      when(f, `projects[${i}].dates.start`, p.dates.start);
      when(f, `projects[${i}].dates.end`, p.dates.end);
      when(f, `projects[${i}].dates.updated`, p.dates.updated);
    }
    (p.releases ?? []).forEach((r, j) =>
      when(f, `projects[${i}].releases[${j}].date`, r.date),
    );
    (p.commits ?? []).forEach((m, j) =>
      when(f, `projects[${i}].commits[${j}].date`, m.date),
    );
    if (p.framing === "past-role" || p.framing === "past-venture")
      past(f, `projects[${i}].dates.end`, p.framing, p.dates?.end);
    const hasMdx = Object.hasOwn(ctx.mdx, p.slug);
    if (p.readme === true && !hasMdx)
      fail(
        f,
        `projects[${i}].readme`,
        "readme is true but the case-study file is missing",
      );
    if (p.readme !== true && hasMdx)
      fail(
        f,
        `projects[${i}].readme`,
        "a case-study file exists but readme is not true",
      );
  });
  c.experience.forEach((e, i) => {
    const f = "content/experience.ts";
    when(f, `experience[${i}].dates.start`, e.dates.start);
    when(f, `experience[${i}].dates.end`, e.dates.end);
    past(f, `experience[${i}].dates.end`, e.framing, e.dates.end);
  });
  c.timeline.forEach((t, i) => {
    when("content/timeline.ts", `timeline[${i}].start`, t.start);
    when("content/timeline.ts", `timeline[${i}].end`, t.end);
  });
  c.achievements.forEach((a, i) =>
    when("content/achievements.ts", `achievements[${i}].when`, a.when),
  );
  when("content/now.ts", "now.updated", c.now.updated);
  c.now.items.forEach((n, i) =>
    when("content/now.ts", `now.items[${i}].since`, n.since),
  );
  return out;
};
