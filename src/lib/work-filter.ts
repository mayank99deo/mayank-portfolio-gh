// The /work filter as plain data: five plain-word types over the framings, and the query-string round trip. Pure and
// import-free of content, so the filter island can use it.
import type { Framing, Track } from "../../content/schema.ts";

export const TYPES = [
  { key: "work", label: "At work", framings: ["employer", "past-role"] },
  {
    key: "own",
    label: "My own builds",
    framings: ["past-venture", "side-project", "personal"],
  },
  { key: "open-source", label: "Open source", framings: ["open-source"] },
  {
    key: "built-for",
    label: "Built for people I know",
    framings: ["collab"],
  },
  { key: "creator", label: "Creator", framings: ["creator"] },
] as const;

export type TypeKey = (typeof TYPES)[number]["key"];

export interface Filter {
  track?: Track;
  type?: TypeKey;
}

export const FILTER_TRACKS: readonly Track[] = [
  "build",
  "automate",
  "create",
  "analyse",
];

export function typeOf(framing: Framing): TypeKey {
  const t = TYPES.find((x) =>
    (x.framings as readonly string[]).includes(framing),
  );
  if (!t) throw new Error(`work filter: no type for framing "${framing}"`);
  return t.key;
}

/** "?track=automate&type=own" → both; unknown or empty values are dropped. */
export function parseFilter(search: string): Filter {
  const params = new URLSearchParams(search);
  const track = params.get("track");
  const type = params.get("type");
  const out: Filter = {};
  if (track && (FILTER_TRACKS as readonly string[]).includes(track))
    out.track = track as Track;
  if (type && TYPES.some((t) => t.key === type)) out.type = type as TypeKey;
  return out;
}

/** "" | "?track=build" | "?track=build&type=creator". */
export function filterSearch(f: Filter): string {
  const parts: string[] = [];
  if (f.track) parts.push(`track=${f.track}`);
  if (f.type) parts.push(`type=${f.type}`);
  return parts.length ? `?${parts.join("&")}` : "";
}

export function matches(
  item: { tracks: readonly string[]; group: string },
  f: Filter,
): boolean {
  if (f.track && !item.tracks.includes(f.track)) return false;
  if (f.type && item.group !== f.type) return false;
  return true;
}
