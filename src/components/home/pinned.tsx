// Pinned: the six cards he'd show first, and the track switcher that re-sorts them (spec §5.10; design v3 §5.8).
// The heading carries keynote 2 and its slip. The switcher island renders the buttons and the grid; the cards are
// server-rendered and passed in as children, in the cards prop's order.
import { copy } from "@content/site";
import { cardModel } from "@/lib/cards";
import { getFeatured } from "@/lib/content";
import { TrackSwitcher } from "@/components/islands/track-switcher";
import { Keynote, NoteSlip } from "./keynote";
import { PinnedCard } from "./pinned-card";

export function Pinned() {
  const cards = getFeatured().map(cardModel);
  return (
    <section className="pinned-sec" aria-labelledby="pinned-h" data-js-stop="pinned">
      <h2 id="pinned-h">
        Pinned <Keynote anchorId="pinned" n={2} />
      </h2>
      <NoteSlip anchorId="pinned" />
      <TrackSwitcher
        labels={copy.heroC.labels}
        cards={cards.map((c) => ({ slug: c.slug, tracks: c.tracks }))}
      >
        {cards.map((c) => (
          <PinnedCard key={c.slug} card={c} />
        ))}
      </TrackSwitcher>
    </section>
  );
}
