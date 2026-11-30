"use client";
// The 404 is one static page, so the path it was opened at is known only in the browser. This fills it into the
// error line and offers the nearest real page. Both keep their height before and after, so nothing shifts.
// Next ships the root not-found's islands with every page, so the matcher is fetched only when a 404 renders.
import { useEffect, useState } from "react";
import { EVENTS } from "@/lib/keys";

const MAX_SHOWN = 60;

function shown(path: string): string {
  let p = path;
  try {
    p = decodeURIComponent(path);
  } catch {
    /* show it as typed */
  }
  return p.length > MAX_SHOWN ? `${p.slice(0, MAX_SHOWN - 1)}…` : p;
}

export function NotFoundHint({ routes }: { routes: string[] }) {
  const [found, setFound] = useState<{ path: string; near?: string }>();
  useEffect(() => {
    const path = window.location.pathname;
    let live = true;
    import("@/lib/fuzzy").then(
      ({ closestRoute }) =>
        live &&
        setFound({ path: shown(path), near: closestRoute(path, routes) }),
      () => live && setFound({ path: shown(path) }), // no suggestion, but still the real path
    );
    return () => {
      live = false;
    };
  }, [routes]);
  return (
    <>
      {/* Two fixed lines: the path line never wraps (a long path ends in an ellipsis), so filling it in moves
          nothing below it. */}
      <p className="nf-error" data-js-nf-error>
        <span className="nf-path">
          {found ? `error: '${found.path}'` : "error: this address"}
        </span>{" "}
        <span>didn&apos;t match any page on this site.</span>
      </p>
      <p className="nf-hint" data-js-nf-hint aria-live="polite">
        {found?.near ? (
          <>
            Did you mean <a href={found.near}>{found.near}</a>?
          </>
        ) : null}
      </p>
    </>
  );
}

/** Opens the command palette: Task 13's palette host listens for the event. */
export function SearchSiteButton() {
  return (
    <button
      className="btn nf-search"
      type="button"
      aria-keyshortcuts="Meta+K Control+K"
      onClick={() => window.dispatchEvent(new CustomEvent(EVENTS.palette))}
    >
      Search the site <kbd>⌘K</kbd>
    </button>
  );
}
