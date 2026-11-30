// One pinned card: name, state label, a two-line summary, the tracks it sits on (a shape and a name each), the chip in
// pencil Kalam, a source link when the repo is public, and the before → after diff button at the foot's end. Server-rendered; the card's height
// is fixed in CSS so the diff overlay never changes layout. Its tracks ride on data-tracks for the switcher's CSS.
import { Octicon } from "@/components/shell/icons";
import { DiffCard } from "./diff-card";
import type { CardModel } from "@/lib/cards";

const TRACK_NAME = {
  build: "Build",
  automate: "Automate",
  create: "Create",
  analyse: "Analyse",
} as const;

export function PinnedCard({ card }: { card: CardModel }) {
  return (
    <article
      className="pin"
      data-tracks={card.tracks.join(" ")}
      data-slug={card.slug}
    >
      <div className="pin-top">
        <Octicon name={card.icon} />
        <h3 className="pin-name">
          <a href={card.href}>{card.name}</a>
        </h3>
        <span className={card.label.live ? "pin-label live" : "pin-label"}>
          {card.label.text}
        </span>
      </div>
      <p className="pin-desc">{card.summary}</p>
      <div className="pin-foot">
        {card.tracks.map((t) => (
          <span key={t} className="pin-t">
            <i className={`g g-${t}`} aria-hidden="true" />
            {TRACK_NAME[t]}
          </span>
        ))}
        {card.chip ? (
          <span className={card.quiet ? "pin-chip quiet" : "pin-chip"}>
            {card.chip}
          </span>
        ) : null}
        {card.source ? (
          <a
            className="pin-src"
            href={card.source.href}
            target="_blank"
            rel="noopener"
          >
            Source<span className="vh"> for {card.name}</span>
          </a>
        ) : null}
        {card.diff ? <DiffCard name={card.name} diff={card.diff} /> : null}
      </div>
    </article>
  );
}
