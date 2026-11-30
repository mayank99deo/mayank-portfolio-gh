"use client";
// The track switcher: All, then Build, Automate and Create. The visuals (which button is pressed, which cards lead
// and which recede) are CSS keyed on html[data-track], which the head script sets from ?track= before first paint, so a
// shared link paints sorted and nothing moves when this hydrates. This island keeps the DOM in step with what CSS
// shows: on mount it reorders its children with orderFor (same order CSS already gave, no visual change), and
// on a click or a site:track event it
//   - reorders inside a view transition (type "reshuffle"; none under reduced motion),
//   - sets html[data-track] in the same commit, so the old snapshot is still the old order,
//   - replaces the URL's ?track= without a history entry (dropped for All),
//   - says "Showing 2 Automate projects first" in a permanent status region.
import {
  ViewTransition,
  addTransitionType,
  startTransition,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { ReactElement } from "react";
import { EVENTS } from "@/lib/keys";
import { matchCount, orderFor } from "@/lib/track-order";
import type { TrackKey } from "@/lib/track-order";

interface Props {
  labels: string[];
  cards: { slug: string; tracks: string[] }[];
  children: ReactElement[];
}

export function TrackSwitcher({ labels, cards, children }: Props) {
  if (process.env.NODE_ENV !== "production" && children.length !== cards.length)
    console.error(
      `track-switcher: ${children.length} children for ${cards.length} cards (they are matched by position)`,
    );
  const keys = labels.map((l) => l.toLowerCase());
  const [track, setTrack] = useState("all");
  const [said, setSaid] = useState("");
  const synced = useRef(false);
  const goRef = useRef<((next: string) => void) | null>(null);

  // On mount: pick up the track the head script set, and listen for the site's track event.
  useEffect(() => {
    const html = document.documentElement;
    const read = () => html.dataset.track ?? "all";
    const go = (next: string) => {
      if (next === read() || (next !== "all" && !keys.includes(next))) return;
      const n = matchCount(next as TrackKey, cards);
      const label = labels[keys.indexOf(next)];
      setSaid(
        next === "all"
          ? `Showing all ${cards.length} projects`
          : `Showing ${n} ${label} ${n === 1 ? "project" : "projects"} first`,
      );
      const motion =
        "startViewTransition" in document &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (motion)
        startTransition(() => {
          addTransitionType("reshuffle");
          setTrack(next);
        });
      else setTrack(next);
      const url = new URL(location.href);
      if (next === "all") url.searchParams.delete("track");
      else url.searchParams.set("track", next);
      history.replaceState(history.state, "", url);
    };
    const onTrack = (e: Event) => {
      const d = (e as CustomEvent<string | { track?: string }>).detail;
      go(typeof d === "string" ? d : (d?.track ?? "all"));
    };
    synced.current = true;
    // Once, after hydration: the server rendered "all", the head script may have set another track on <html>.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTrack(keys.includes(read()) ? read() : "all");
    window.addEventListener(EVENTS.track, onTrack);
    goRef.current = go;
    return () => {
      goRef.current = null;
      window.removeEventListener(EVENTS.track, onTrack);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The attribute CSS reads changes in the same commit as the new order, so the view transition's old snapshot is old.
  useLayoutEffect(() => {
    if (!synced.current) return;
    const html = document.documentElement;
    if (track === "all") delete html.dataset.track;
    else html.dataset.track = track;
  }, [track]);

  // children[i] is cards[i]'s card: matched by position, since a streamed child can arrive without its key.
  const bySlug = new Map(cards.map((c, i) => [c.slug, children[i]]));
  return (
    <>
      <div className="pin-switch">
        <div className="pin-seg" role="group" aria-label="Show work by track">
          {["all", ...keys].map((k, i) => (
            <button
              key={k}
              type="button"
              data-js-track={k}
              aria-pressed={k === track}
              onClick={() => goRef.current?.(k)}
            >
              {i > 0 ? <i className={`g g-${k}`} aria-hidden="true" /> : null}
              {i === 0 ? "All" : labels[i - 1]}
            </button>
          ))}
        </div>
      </div>
      <p className="vh" role="status">
        {said}
      </p>
      <div className="pinned">
        {orderFor(track as TrackKey, cards).map((slug) => (
          <ViewTransition
            key={slug}
            default="none"
            update={{ reshuffle: "pin-move", default: "none" }}
          >
            {bySlug.get(slug)}
          </ViewTransition>
        ))}
      </div>
    </>
  );
}
