// Server-side career data: graph items, the month-by-month feed and the ticker lines.
import { experience } from "../../content/experience.ts";
import { timeline } from "../../content/timeline.ts";
import { getTopLevelProjects } from "./content.ts";
import { dayRange, monthNames } from "./graph.ts";
import type { DayKey, GraphItem, GraphMilestone } from "./graph.ts";
import type { Track, When } from "../../content/schema.ts";

export interface FeedEntry {
  id: string;
  when: When;
  dateLabel: string;
  text: string;
  tracks: Track[];
  milestone: boolean;
}
export interface FeedGroup {
  key: string;
  heading: string;
  entries: FeedEntry[];
}
export interface FeedYear {
  year: number | "earlier";
  groups: FeedGroup[];
}

const pad2 = (n: number): string => String(n).padStart(2, "0");

function linkedSlugs(): Set<string> {
  return new Set(experience.flatMap((e) => (e.project ? [e.project] : [])));
}

export function graphItems(today: DayKey): GraphItem[] {
  const out: GraphItem[] = [];
  for (const e of experience) {
    const r = dayRange(e.dates.start, e.dates.end, today);
    if (r) out.push({ id: e.id, title: e.short ?? e.org, tracks: e.tracks, ...(e.framing === "employer" ? { employer: true } : {}), ...r });
  }
  const linked = linkedSlugs();
  for (const p of getTopLevelProjects()) {
    if (!p.dates || linked.has(p.slug)) continue;
    const r = dayRange(p.dates.start, p.dates.end, today);
    if (r) out.push({ id: p.slug, title: p.title, tracks: p.tracks, ...r });
  }
  return out;
}

export function graphMilestones(): GraphMilestone[] {
  const out: GraphMilestone[] = [];
  for (const t of timeline) {
    if (t.kind !== "milestone") continue;
    if (t.start.length !== 10) continue; // day precision only
    out.push({ day: t.start as DayKey, title: t.title, note: t.note, tracks: t.track ? [t.track] : [] });
  }
  return out;
}

export function graphYears(today: DayKey): number[] {
  const last = Number(today.slice(0, 4));
  const first = Math.min(last, ...graphItems(today).map((i) => Number(i.from.slice(0, 4))));
  const years: number[] = [];
  for (let y = last; y >= first; y--) years.push(y);
  return years;
}

/* ---------- feed ---------- */

interface Raw extends FeedEntry {
  sort: string; // yyyy-mm-dd, for ordering newest first
}

const sortKey = (w: When): string => {
  const [y, m, d] = w.split("-");
  return `${y}-${m ?? "01"}-${d ?? "01"}`;
};
const pastToday = (w: When, today: DayKey): boolean => sortKey(w) > today;

const dayNum = (w: string): number => Number(w.split("-")[2]);
const monthIx = (w: string): number => Number(w.split("-")[1]) - 1;
const abbr = (w: string): string => `${dayNum(w)} ${monthNames[monthIx(w)].slice(0, 3)}`;

function dateLabel(start: When, end: When | undefined, period?: string): string {
  if (period) return period;
  if (start.length !== 10) return "";
  if (!end || end === start || end.length !== 10) return abbr(start);
  const [sy, sm] = start.split("-");
  const [ey, em] = end.split("-");
  if (sy === ey && sm === em) return `${dayNum(start)}–${dayNum(end)} ${monthNames[monthIx(end)].slice(0, 3)} ${ey}`;
  const left = sy === ey ? abbr(start) : `${abbr(start)} ${sy}`;
  return `${left} – ${abbr(end)} ${ey}`;
}

function rawEntries(today: DayKey): Raw[] {
  const out: Raw[] = [];
  const add = (r: FeedEntry) => {
    if (!pastToday(r.when, today)) out.push({ ...r, sort: sortKey(r.when) });
  };
  for (const e of experience) {
    if (e.feed.start)
      add({ id: `${e.id}:start`, when: e.dates.start, dateLabel: dateLabel(e.dates.start, undefined), text: e.feed.start, tracks: e.tracks, milestone: false });
    if (e.feed.end && e.dates.end && e.dates.end !== "present")
      add({ id: `${e.id}:end`, when: e.dates.end, dateLabel: dateLabel(e.dates.end, undefined), text: e.feed.end, tracks: e.tracks, milestone: false });
  }
  const linked = linkedSlugs();
  for (const p of getTopLevelProjects()) {
    if (linked.has(p.slug) || !p.dates || !p.feed?.start) continue;
    add({ id: `${p.slug}:start`, when: p.dates.start, dateLabel: dateLabel(p.dates.start, undefined), text: p.feed.start, tracks: p.tracks, milestone: false });
  }
  for (const t of timeline) {
    const tracks: Track[] = t.track ? [t.track] : [];
    if (t.kind === "milestone") {
      add({ id: t.id, when: t.start, dateLabel: dateLabel(t.start, t.end === "present" ? undefined : t.end, t.period), text: t.title, tracks, milestone: true });
      continue;
    }
    // A span with no feed lines is told by its title, at its start.
    const startText = t.feed ? t.feed.start : t.title;
    if (startText)
      add({ id: `${t.id}:start`, when: t.start, dateLabel: dateLabel(t.start, undefined, t.period), text: startText, tracks, milestone: false });
    if (t.feed?.end && t.end && t.end !== "present")
      add({ id: `${t.id}:end`, when: t.end, dateLabel: dateLabel(t.end, undefined), text: t.feed.end, tracks, milestone: false });
  }
  return out;
}

const byNewest = (a: Raw, b: Raw): number => (a.sort < b.sort ? 1 : a.sort > b.sort ? -1 : 0);
const strip = (r: Raw): FeedEntry => ({
  id: r.id,
  when: r.when,
  dateLabel: r.dateLabel,
  text: r.text,
  tracks: r.tracks,
  milestone: r.milestone,
});

/** Earlier has no month or year heading above it, so each of its labels names its own year (and month). */
function withYear(r: Raw): FeedEntry {
  const e = strip(r);
  const [y, m] = r.when.split("-");
  if (/\d{4}|–\d\d$/.test(e.dateLabel)) return e;
  const label = e.dateLabel || (m ? monthNames[Number(m) - 1].slice(0, 3) : "");
  return { ...e, dateLabel: label ? `${label} ${y}` : y };
}

export function feedYears(today: DayKey): FeedYear[] {
  const raws = rawEntries(today).sort(byNewest); // Array#sort is stable: ties keep content order
  const years = graphYears(today);
  const firstYear = years[years.length - 1];
  const result: FeedYear[] = years.map((year) => {
    const inYear = raws.filter((r) => Number(r.when.slice(0, 4)) === year);
    const groups: FeedGroup[] = [];
    for (let m = 12; m >= 1; m--) {
      const k = `${year}-${pad2(m)}`;
      const entries = inYear.filter((r) => r.when.length > 4 && r.when.slice(0, 7) === k).map(strip);
      if (entries.length) groups.push({ key: k, heading: `${monthNames[m - 1]} ${year}`, entries });
    }
    const also = inYear.filter((r) => r.when.length === 4).map(strip);
    if (also.length) groups.push({ key: `${year}`, heading: `Also in ${year}`, entries: also });
    return { year, groups };
  });
  const earlier = raws.filter((r) => Number(r.when.slice(0, 4)) < firstYear).map(withYear);
  result.push({
    year: "earlier",
    groups: earlier.length ? [{ key: "earlier", heading: "Earlier", entries: earlier }] : [],
  });
  return result;
}

/* ---------- the graph's list view ---------- */

export interface ListRow {
  id: string;
  text: string;
  tracks: Track[];
  /** "Feb 2026 to Jun 2026", "Jul 2026 to now", or an Earlier entry's label. */
  when: string;
  /** The graph years the row belongs to ("2022"…), or ["earlier"]. */
  years: string[];
  sort: string;
}

const monthYear = (d: DayKey): string => `${monthNames[monthIx(d)].slice(0, 3)} ${d.slice(0, 4)}`;

/**
 * The text alternative to the grid: every span the graph counts, newest first, with the years it touches; then the
 * Earlier entries (school, before the graph's first year), which the list shows in place of a grid.
 */
export function listRows(today: DayKey): ListRow[] {
  const spans = graphItems(today)
    .map((i): ListRow => {
      const a = monthYear(i.from);
      const b = i.to === today ? "now" : monthYear(i.to);
      const years: string[] = [];
      for (let y = Number(i.from.slice(0, 4)); y <= Number(i.to.slice(0, 4)); y++) years.push(String(y));
      return { id: i.id, text: i.title, tracks: i.tracks, when: a === b ? a : `${a} to ${b}`, years, sort: i.from };
    })
    .sort((x, y) => (x.sort < y.sort ? 1 : x.sort > y.sort ? -1 : 0));
  const earlier = feedYears(today).find((f) => f.year === "earlier")?.groups.flatMap((g) => g.entries) ?? [];
  return [
    ...spans,
    ...earlier.map((e): ListRow => ({ id: e.id, text: e.text, tracks: e.tracks, when: e.dateLabel, years: ["earlier"], sort: sortKey(e.when) })),
  ];
}

/* ---------- ticker ---------- */

export function tickerLines(): string[] {
  const lines: string[] = [];
  for (const e of experience) {
    if (e.ticker) lines.push(`${e.short ?? e.org} › ${e.role} › ${e.ticker}`);
  }
  for (const p of getTopLevelProjects()) {
    if (p.ticker) lines.push(`${p.title} › ${p.ticker.role} › ${p.ticker.text}`);
  }
  return lines;
}
