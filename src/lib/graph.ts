// Pure career-graph maths. Type-only imports from content, so it is safe in an island.
// Day maths uses UTC Date methods only; istToday is the one place a time zone is named.
import type { Track, When } from "../../content/schema.ts";

export type DayKey = `${number}-${number}-${number}`;
export type TrackKey = "all" | "build" | "automate" | "create";
export type Level = 0 | 1 | 2 | 3 | 4;

export interface GraphItem {
  id: string;
  title: string;
  tracks: Track[];
  from: DayKey; // inclusive
  to: DayKey; // inclusive
  employer?: boolean; // the current employer: its label comes first and the rest is framed as side work
}
export interface GraphMilestone {
  day: DayKey;
  title: string;
  note?: string;
  tracks: Track[];
}
export interface Cell {
  day: DayKey | null;
  col: number;
  row: number;
  levels: Record<TrackKey, Level>;
  running: string[];
  employer?: string; // the title of the running item that is the employer, when one runs that day
  milestone?: string;
  today?: boolean;
}

export const TRACK_KEYS: TrackKey[] = ["all", "build", "automate", "create"];
const COLS = 54;
const ROWS = 7;
const IST_OFFSET_MS = 330 * 60 * 1000; // Asia/Kolkata is UTC+5:30 all year, with no daylight saving

const pad = (n: number): string => String(n).padStart(2, "0");
const key = (y: number, m: number, d: number): DayKey => `${y}-${pad(m)}-${pad(d)}` as DayKey;
const fromMs = (ms: number): DayKey => {
  const d = new Date(ms);
  return key(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
};
/** The calendar day in Asia/Kolkata, whatever the machine's time zone. */
export function istToday(now: Date): DayKey {
  return fromMs(now.getTime() + IST_OFFSET_MS);
}

export function dayRange(
  start: When,
  end: When | "present" | undefined,
  today: DayKey,
): { from: DayKey; to: DayKey } | null {
  const bound = (w: When, last: boolean): DayKey | null => {
    const [y, m, d] = w.split("-").map(Number);
    if (m === undefined) return null; // year-only: feed only
    if (d !== undefined) return key(y, m, d);
    return last ? key(y, m, new Date(Date.UTC(y, m, 0)).getUTCDate()) : key(y, m, 1);
  };
  const from = bound(start, false);
  if (!from) return null;
  if (end === undefined || end === "present") return { from, to: today };
  const to = bound(end, true);
  return to ? { from, to } : null;
}

function emptyLevels(): Record<TrackKey, Level> {
  return { all: 0, build: 0, automate: 0, create: 0 };
}

export function yearCells(year: number, items: GraphItem[], ms: GraphMilestone[], today: DayKey): Cell[] {
  const jan1 = Date.UTC(year, 0, 1);
  const lead = new Date(jan1).getUTCDay(); // 0 = Sunday
  const cells: Cell[] = [];
  for (let col = 0; col < COLS; col++) {
    for (let row = 0; row < ROWS; row++) {
      const ms0 = jan1 + (col * ROWS + row - lead) * 86_400_000;
      const d = new Date(ms0);
      const k = fromMs(ms0);
      const live = d.getUTCFullYear() === year && k <= today;
      const cell: Cell = { day: live ? k : null, col, row, levels: emptyLevels(), running: [] };
      if (live) {
        const counts = emptyLevels();
        for (const it of items) {
          if (k < it.from || k > it.to) continue;
          cell.running.push(it.title);
          if (it.employer) cell.employer = it.title;
          counts.all++;
          for (const tk of TRACK_KEYS) if (tk !== "all" && it.tracks.includes(tk)) counts[tk]++;
        }
        for (const tk of TRACK_KEYS) cell.levels[tk] = Math.min(counts[tk], 4) as Level;
        const titles = ms.filter((m) => m.day === k).map((m) => m.title);
        if (titles.length) cell.milestone = titles.join("; ");
        if (k === today) cell.today = true;
      }
      cells.push(cell);
    }
  }
  return cells;
}

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/** The column (0–53) each month of `year` starts in: the week that holds its 1st. Month headers span from here. */
export function monthStarts(year: number): number[] {
  const jan1 = Date.UTC(year, 0, 1);
  const lead = new Date(jan1).getUTCDay();
  return MONTHS.map((_, m) => Math.floor(((Date.UTC(year, m, 1) - jan1) / 86_400_000 + lead) / 7));
}

/**
 * Only `track`'s items and launches, so a cell's label counts what its colour shows under that track. "all" keeps
 * everything.
 */
export function forTrack(
  items: GraphItem[],
  ms: GraphMilestone[],
  track: TrackKey,
): [GraphItem[], GraphMilestone[]] {
  if (track === "all") return [items, ms];
  const on = (t: Track[]) => t.includes(track);
  return [items.filter((i) => on(i.tracks)), ms.filter((m) => on(m.tracks))];
}

/** The label for a cell. When the employer runs alongside other things, it comes first and the rest is framed as side
    work (the connector is a UI label, so callers may pass their own). Side-only days read as before. */
export function cellLabel(cell: Cell, sideLabel = "plus on the side:"): string {
  if (!cell.day) return "";
  const [y, m, d] = cell.day.split("-").map(Number);
  const wd = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  const head = `${wd} ${d} ${MONTHS[m - 1]} ${y}`;
  const n = cell.running.length;
  const side = cell.employer ? cell.running.filter((t) => t !== cell.employer) : [];
  const names =
    cell.employer && side.length > 0 ? `${cell.employer}, ${sideLabel} ${side.join(", ")}` : cell.running.join(", ");
  const run = n === 0 ? "Nothing running." : `${n} ${n === 1 ? "thing" : "things"} running: ${names}`;
  return `${head}${cell.milestone ? `, ${cell.milestone}` : ""}. ${run}`;
}

/** The graph's heading for a year, or for the school years before the first graph year ("earlier"). */
export function graphTitle(year: number | "earlier", first: number): string {
  return year === "earlier" ? `Before ${first}` : `What I had running in ${year}`;
}

export { MONTHS as monthNames };
