"use client";
// The /work filter: two labelled selects (Type, Track). The visuals are CSS keyed on html[data-type] and
// html[data-track], which the head script sets from the URL before first paint, so a shared link paints filtered. On
// mount this island sets the selects from those attributes; on change it updates the attributes, replaces the URL
// (no history entry), says "Showing n of total" in a permanent status region, and shows the blankslate at zero.
// Without JS the CSS reads the selects themselves (:has), so choosing an option filters at once. There is no submit
// button: the page is static, so a reload could not keep the filter, and the count stays empty until the island
// has counted (it would otherwise claim every project while fewer show).
import { useEffect, useRef, useState } from "react";
import { Octicon } from "@/components/shell/icons";
import { filterSearch, matches, parseFilter } from "@/lib/work-filter";
import type { Filter } from "@/lib/work-filter";

interface Opt {
  key: string;
  label: string;
}

export function WorkFilter({
  types,
  tracks,
  total,
}: {
  types: Opt[];
  tracks: Opt[];
  total: number;
}) {
  const [shown, setShown] = useState<number | null>(null);
  const typeRef = useRef<HTMLSelectElement>(null);
  const trackRef = useRef<HTMLSelectElement>(null);

  const count = (f: Filter) =>
    [...document.querySelectorAll<HTMLElement>("[data-js-work-item]")].filter(
      (el) =>
        matches(
          {
            tracks: (el.dataset.tracks ?? "").split(" "),
            group: el.dataset.group ?? "",
          },
          f,
        ),
    ).length;

  // Once, after hydration: pick up what the head script set on <html>.
  useEffect(() => {
    const f = parseFilter(location.search);
    if (typeRef.current) typeRef.current.value = f.type ?? "";
    if (trackRef.current) trackRef.current.value = f.track ?? "";
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setShown(count(f));
  }, []);

  function apply() {
    const f = parseFilter(
      `?track=${trackRef.current?.value ?? ""}&type=${typeRef.current?.value ?? ""}`,
    );
    const html = document.documentElement;
    for (const k of ["track", "type"] as const) {
      const v = f[k];
      if (v) html.setAttribute(`data-${k}`, v);
      else html.removeAttribute(`data-${k}`);
    }
    history.replaceState(
      history.state,
      "",
      `${location.pathname}${filterSearch(f)}`,
    );
    setShown(count(f));
  }

  return (
    <div className="work-filter">
      <div className="wf-form">
        <label className="wf-field">
          <span>Type</span>
          <select name="type" ref={typeRef} defaultValue="" onChange={apply}>
            <option value="">All</option>
            {types.map((t) => (
              <option key={t.key} value={t.key}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
        <label className="wf-field">
          <span>Track</span>
          <select name="track" ref={trackRef} defaultValue="" onChange={apply}>
            <option value="">All</option>
            {tracks.map((t) => (
              <option key={t.key} value={t.key}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
        <p className="wf-count" role="status">
          {shown === null ? null : `Showing ${shown} of ${total}`}
        </p>
      </div>
      {shown === 0 ? (
        <div className="blank">
          <Octicon name="repo" className="ico blank-ico" />
          <h2>No projects match.</h2>
          <p>Try another track, or clear the filters.</p>
          <a className="wf-clear" href="/work">
            Clear filters
          </a>
        </div>
      ) : null}
    </div>
  );
}
