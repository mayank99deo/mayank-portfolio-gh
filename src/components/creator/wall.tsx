// #reels: the wall. With reel links it is the click-to-load island; without any (v1) it is a kraft mock-up per channel
// in Home's reel grammar, a blank slate that says why, and the one Hinglish line on kraft tape.
import { pages } from "@content/pages";
import { reelCards } from "@/lib/home";
import { studioPage } from "@/lib/studio";
import { ReelMock } from "@/components/home/reels";
import { ReelWall } from "@/components/islands/reel-wall";
import { Blankslate } from "@/components/shell/blankslate";

export function Wall() {
  const { reels, channels } = studioPage();
  const captions = new Map(reelCards().map((c) => [c.slug, c]));
  return (
    <section
      id="reels"
      className="reels cr-sec"
      aria-labelledby="reels-h"
    >
      <h2 id="reels-h" className="sec-h">
        Reels
      </h2>
      {reels.length > 0 ? (
        <ReelWall reels={reels} />
      ) : (
        <>
          <div className="studio">
            {channels.map((c) => {
              const card = captions.get(c.slug);
              return (
                <ReelMock
                  key={c.slug}
                  slug={c.slug}
                  name={c.name}
                  caption={
                    card
                      ? { before: card.before, em: card.em, after: card.after }
                      : undefined
                  }
                  href={`#${c.slug}`}
                />
              );
            })}
          </div>
          <Blankslate icon="video" title="Nothing to play yet">
            {pages.creator.wallEmpty}
          </Blankslate>
        </>
      )}
      <p className="tape-row">
        <span className="tape">{pages.creator.tape}</span>
      </p>
    </section>
  );
}
