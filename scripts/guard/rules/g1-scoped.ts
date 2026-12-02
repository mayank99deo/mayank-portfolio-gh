import { CONTENT_FILE, scan } from "./scan.ts";
import { CURRENT_FROM } from "../current.ts";
import type { Source } from "./scan.ts";
import type { SourceContext, SourceRule, Violation } from "../types.ts";

const IN_SCOPE_FRAMING = new Set([
  "side-project",
  "creator",
  "collab",
  "open-source",
  "personal",
]);

/** A bare year counts as its last month, so "2026" reaches July 2026 onward. */
function monthKey(when: string): string {
  return when.length === 4 ? `${when}-12` : when.slice(0, 7);
}

/** In scope: personal framing, still running or no end, or a start or end from July 2026. */
function inScope(framing: string, start?: string, end?: string): boolean {
  if (IN_SCOPE_FRAMING.has(framing)) return true;
  if (!start || !end || end === "present") return true;
  return monthKey(start) >= CURRENT_FROM || monthKey(end) >= CURRENT_FROM;
}

export const g1: SourceRule = (ctx: SourceContext): Violation[] => {
  const c = ctx.content;
  const sources: Source[] = [];
  const factIds = new Set<string>();
  const addFact = (id: string | undefined) => {
    if (id) factIds.add(id);
  };

  const outOfScopeSlugs = new Set<string>();
  c.projects.forEach((p, i) => {
    if (!inScope(p.framing, p.dates?.start, p.dates?.end)) {
      outOfScopeSlugs.add(p.slug);
      return;
    }
    sources.push({
      file: CONTENT_FILE.projects,
      root: `projects[${i}]`,
      value: p,
    });
    p.outcomes.forEach((o) => addFact(o.fact));
    addFact(p.chip);
    p.diffs?.forEach((d) => d.facts?.forEach(addFact));
  });
  c.experience.forEach((e, i) => {
    if (!inScope(e.framing, e.dates.start, e.dates.end)) return;
    sources.push({
      file: CONTENT_FILE.experience,
      root: `experience[${i}]`,
      value: e,
    });
    e.outcomes?.forEach((o) => addFact(o.fact));
  });
  c.timeline.forEach((t, i) => {
    if (inScope(t.framing, t.start, t.end)) {
      sources.push({
        file: CONTENT_FILE.timeline,
        root: `timeline[${i}]`,
        value: t,
      });
    }
  });
  // Achievements: in scope when undated or dated from July 2026.
  c.achievements.forEach((a, i) => {
    if (a.when && monthKey(a.when) < CURRENT_FROM) return;
    sources.push({
      file: CONTENT_FILE.achievements,
      root: `achievements[${i}]`,
      value: a,
    });
    addFact(a.fact);
  });
  for (const key of [
    "profile",
    "copy",
    "now",
    "channels",
    "reels",
    "tour",
    "pages",
    "skills",
  ] as const) {
    sources.push({ file: CONTENT_FILE[key], root: key, value: c[key] });
  }
  // Fact labels and values shown through in-scope items.
  const facts = c.facts as Record<string, unknown>;
  for (const id of factIds) {
    if (id in facts)
      sources.push({
        file: CONTENT_FILE.facts,
        root: `facts.${id}`,
        value: facts[id],
      });
  }
  // MDX: every file is scanned except those of known out-of-scope projects.
  for (const [slug, source] of Object.entries(ctx.mdx)) {
    if (!outOfScopeSlugs.has(slug)) {
      sources.push({
        file: `content/case-studies/${slug}.mdx`,
        root: "mdx",
        value: source,
      });
    }
  }
  return scan("G1", ctx.terms.scoped, sources, ctx.terms);
};
