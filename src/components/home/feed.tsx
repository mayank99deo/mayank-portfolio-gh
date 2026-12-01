// "Month by month" (design v3 §5.13): the graph's story as a list, newest first, on a copper trace with tinned pads.
// Every graph year is rendered, plus Earlier (his school years); with JS the section's data-year (set by the graph
// island, next to the graph's) shows one year at a time through the graph's <style>, and without JS every year shows.
// Each event has its first track's glyph on a pad and its date on the right; launches are circled in pencil. Under
// html[data-track] the events of other tracks recede by colour; events with no track (education) never do. Below the
// feed: the up line, then "How I got here".
import { Fragment } from "react";
import { feedYears } from "@/lib/career";
import type { FeedGroup } from "@/lib/career";
import type { DayKey } from "@/lib/graph";
import { pageFor } from "@/lib/routes";
import { Keynote, NoteSlip } from "./keynote";
import { Upline } from "./upline";

type Year = number | "earlier";

/** "November 2026" reads as a bold month and a quiet year; "Earlier" has no year. */
function GroupHeading({ group }: { group: FeedGroup }) {
  const m = /^(.*) (\d{4})$/.exec(group.heading);
  return (
    <h3 className="month">
      {m ? (
        <>
          {m[1]} <span>{m[2]}</span>
        </>
      ) : (
        group.heading
      )}
    </h3>
  );
}

export function Feed({ today, years }: { today: DayKey; years: Year[] }) {
  const about = pageFor("about");
  return (
    <section
      id="feed"
      className="feed-sec"
      aria-labelledby="feed-h"
      data-year={years[0]}
    >
      <h2 id="feed-h" className="sec-h feed-h">
        Month by month <Keynote anchorId="feed" n={4} />
      </h2>
      <NoteSlip anchorId="feed" />
      {feedYears(today).map((fy) =>
        fy.groups.length ? (
          <div key={fy.year} className="feed-year" data-y={fy.year}>
            {fy.groups.map((g) => (
              <Fragment key={g.key}>
                <GroupHeading group={g} />
                <ul>
                  {g.entries.map((e) => (
                    <li
                      key={e.id}
                      className={e.milestone ? "event ms" : "event"}
                      data-t={e.tracks.join(" ") || undefined}
                    >
                      <i
                        className={`g g-${e.tracks[0] ?? "none"}`}
                        aria-hidden="true"
                      />
                      {e.text}
                      {e.dateLabel ? (
                        <time dateTime={e.when}>{e.dateLabel}</time>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </Fragment>
            ))}
          </div>
        ) : (
          <p key={fy.year} className="feed-none" data-y={fy.year}>
            Nothing dated in this year yet.
          </p>
        ),
      )}
      <Upline />
      <a className="btn feed-more" href={about.path}>
        How I got here
      </a>
    </section>
  );
}
