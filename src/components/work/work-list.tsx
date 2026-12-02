// The Repositories list: the grid of pinned-style plates, then the Archive shelf as compact rows. Each card and row
// carries data-tracks and data-group, which the filter's CSS hides on.
import { PinnedCard } from "@/components/home/pinned-card";
import { TrackTag } from "@/components/shell/track-tag";
import type { WorkCard } from "@/lib/work";

export function WorkGrid({ cards }: { cards: WorkCard[] }) {
  return (
    <div className="work-grid">
      {cards.map((c) => (
        <div
          key={c.slug}
          className="work-cell"
          data-js-work-item=""
          data-tracks={c.tracks.join(" ")}
          data-group={c.group}
        >
          <PinnedCard card={c} />
        </div>
      ))}
    </div>
  );
}

export function ArchiveRows({
  cards,
  title,
  lead,
}: {
  cards: WorkCard[];
  title: string;
  lead: string;
}) {
  return (
    <section
      className="work-archive"
      aria-labelledby="archive-h"
      data-js-work-shelf=""
    >
      <h2 id="archive-h">{title}</h2>
      <p className="work-archive-lead">{lead}</p>
      <ul className="arch-list">
        {cards.map((c) => (
          <li
            key={c.slug}
            className="arch-row"
            data-js-work-item=""
            data-tracks={c.tracks.join(" ")}
            data-group={c.group}
          >
            <a className="arch-name" href={c.href}>
              {c.name}
            </a>
            <span className="arch-desc">{c.summary}</span>
            <span className="arch-meta">
              {c.tracks.map((t) => (
                <TrackTag key={t} track={t} />
              ))}
              <span className="pin-label">{c.label.text}</span>
              {c.period ? (
                <span className="arch-period">{c.period}</span>
              ) : null}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
