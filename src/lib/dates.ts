// Dates as the site prints them. Pure: content stores ISO-shaped strings at day, month or year precision.
import type { When } from "../../content/schema.ts";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

/** "2026-11-01" → "1 Nov 2026", "2025-08" → "Aug 2025", "2024" → "2024". */
export function whenLabel(w: When): string {
  const [y, m, d] = w.split("-");
  if (m === undefined) return y;
  const month = MONTHS[Number(m) - 1];
  return d === undefined ? `${month} ${y}` : `${Number(d)} ${month} ${y}`;
}

/** "Aug 2025 – Oct 2025", "Jul 2026 – present"; the same month reads once; years read "2022 – 2026". */
export function periodLabel(start: When, end?: When | "present"): string {
  const a = whenLabel(start);
  if (end === undefined) return a;
  if (end === "present") return `${a} – present`;
  const b = whenLabel(end);
  return a === b ? a : `${a} – ${b}`;
}
