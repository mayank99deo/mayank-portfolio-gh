// Storage keys and custom event names shared by the head script and the islands. One place, so no two pieces of
// the page ever disagree on a string.

/** Web Storage keys. `banner` and `keys` hold "off" once the visitor turns them off. */
export const STORE = {
  banner: "banner",
  keys: "keys",
  quip: "quip",
  draft: "contact:draft",
  ticket: "ticket",
  ticketOff: "ticket:off",
  recent: "palette:recent",
} as const;

export type StoreKey = keyof typeof STORE;

/** Where each key lives: choices that outlive the tab in localStorage, per-visit state in sessionStorage. */
export const STORE_AREA = {
  banner: "local",
  keys: "local",
  recent: "local",
  quip: "session",
  draft: "session",
  ticket: "session",
  ticketOff: "session",
} as const satisfies Record<StoreKey, "local" | "session">;

/** Custom events dispatched on `window`. */
export const EVENTS = {
  track: "site:track",
  notes: "site:notes",
  palette: "site:palette",
  ticket: "site:ticket",
} as const;
