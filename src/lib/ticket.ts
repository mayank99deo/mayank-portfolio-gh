// The Journey ticket's rules, kept pure so the island stays small and the dwell logic is tested here. A section is
// punched once it has been mostly on screen for DWELL_MS without a break; punches are idempotent and always come back
// in STOPS order.
import { STORE } from "./keys.ts";
import { safeStore } from "./storage.ts";

export const STOPS = [
  "readme",
  "pinned",
  "numbers",
  "reels",
  "graph",
  "upline",
  "composer",
] as const;
export type Stop = (typeof STOPS)[number];
export const DWELL_MS = 1500;

export interface TicketState {
  punched: Stop[];
  since: Partial<Record<Stop, number>>;
}

export const EMPTY: TicketState = { punched: [], since: {} };

const inOrder = (set: Iterable<Stop>): Stop[] => {
  const have = new Set(set);
  return STOPS.filter((s) => have.has(s));
};

/** At least 60% of the section is showing, or what shows fills at least 60% of the viewport (tall sections). */
export function mostlyVisible(
  ratio: number,
  visibleHeight: number,
  viewportHeight: number,
): boolean {
  if (ratio >= 0.6) return true;
  return viewportHeight > 0 && visibleHeight >= 0.6 * viewportHeight;
}

/** A section came into, or left, "mostly visible" at time `now`. Leaving early forgets the start time. */
export function onVisibility(
  s: TicketState,
  stop: Stop,
  visible: boolean,
  now: number,
): TicketState {
  if (s.punched.includes(stop)) return s;
  if (visible) {
    if (s.since[stop] !== undefined) return s;
    return { ...s, since: { ...s.since, [stop]: now } };
  }
  if (s.since[stop] === undefined) return s;
  const since = { ...s.since };
  delete since[stop];
  return { ...s, since };
}

/** Punches every stop that has been visible for DWELL_MS, and says which ones are new. */
export function due(
  s: TicketState,
  now: number,
): { state: TicketState; punched: Stop[] } {
  const fresh = STOPS.filter((k) => {
    const t = s.since[k];
    return t !== undefined && now - t >= DWELL_MS && !s.punched.includes(k);
  });
  if (fresh.length === 0) return { state: s, punched: [] };
  const since = { ...s.since };
  for (const k of fresh) delete since[k];
  return {
    state: { punched: inOrder([...s.punched, ...fresh]), since },
    punched: fresh,
  };
}

/** What sessionStorage holds, read defensively: junk is nothing, unknown stops are dropped, order is STOPS order. */
export function parsePunched(raw: string | null): Stop[] {
  if (!raw) return [];
  try {
    const v: unknown = JSON.parse(raw);
    if (!Array.isArray(v)) return [];
    return inOrder(v.filter((x): x is Stop => STOPS.includes(x as Stop)));
  } catch {
    return [];
  }
}

export function isComplete(punched: Stop[]): boolean {
  return STOPS.every((s) => punched.includes(s));
}

/** The ticket's storage, through the safe store: a throwing storage reads as nothing punched and drops writes. */
export function loadPunched(get: () => Storage): Stop[] {
  return parsePunched(safeStore(get).get(STORE.ticket));
}
export function savePunched(get: () => Storage, punched: Stop[]): void {
  safeStore(get).set(STORE.ticket, JSON.stringify(punched));
}
