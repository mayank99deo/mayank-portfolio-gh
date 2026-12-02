// Which pinned cards lead for a track. Pure and import-free, so the track switcher island can use it without pulling
// content into its bundle.
import type { Track } from "../../content/schema.ts";

export const TRACK_LABEL: Record<Track, string> = {
  build: "Build",
  automate: "Automate",
  create: "Create",
  analyse: "Analyse",
};

export type TrackKey = "all" | Track;

/** Slugs with the cards on `track` first; each group keeps its own order. "all" keeps everything as given. */
export function orderFor(
  track: TrackKey,
  cards: { slug: string; tracks: readonly string[] }[],
): string[] {
  if (track === "all") return cards.map((c) => c.slug);
  const hit = (c: { tracks: readonly string[] }) => c.tracks.includes(track);
  return [...cards.filter(hit), ...cards.filter((c) => !hit(c))].map(
    (c) => c.slug,
  );
}

/** How many of the cards are on `track`. */
export function matchCount(
  track: TrackKey,
  cards: { tracks: readonly string[] }[],
): number {
  return track === "all"
    ? cards.length
    : cards.filter((c) => c.tracks.includes(track)).length;
}
