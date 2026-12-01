// "After hours, I make reels": four cardboard mock-ups in his reel grammar (design v3 §5.6; spec §5.10). Honest
// placeholders until his reel links arrive: no embeds and no posters. Each kraft card has its channel's chip, a black
// marker doodle (with the ink wobble) and the caption plate with one rail-yellow word. The last card is his wall: the
// Digital Mayank sticker on lime, whose caption carries the page's one hot-lime word. Cards are 4:5 (spec §5.10).
import type { ReactNode } from "react";
import { profile } from "@content/site";
import { reelCards } from "@/lib/home";
import type { ReelCardModel } from "@/lib/home";
import { pageFor } from "@/lib/routes";

// The mock's doodles, by channel. Path numbers are comma-separated: the guard reads long spaced digit runs as phones.
const DOODLES: Record<string, ReactNode> = {
  // a staircase climbing to an arrow: zero to live, step by step
  knowai: (
    <>
      <path d="M6,72H32V52H58V32H84V10" />
      <path d="M78,16L84,9.5L90,16" />
    </>
  ),
  // five candles over a baseline
  "trading-kar": (
    <>
      <path d="M14,18V66M30,30V70M46,10V52M62,22V60M78,6V44" />
      <rect x="9" y="30" width="10" height="24" rx="1" />
      <rect
        x="25"
        y="40"
        width="10"
        height="20"
        rx="1"
        fill="currentColor"
        fillOpacity=".25"
      />
      <rect x="41" y="20" width="10" height="22" rx="1" />
      <rect
        x="57"
        y="30"
        width="10"
        height="20"
        rx="1"
        fill="currentColor"
        fillOpacity=".25"
      />
      <rect x="73" y="12" width="10" height="22" rx="1" />
      <path d="M4,76c20,-3,60,-2,92,-4" strokeWidth="1.4" />
    </>
  ),
  // half a pitch: the halfway line, the centre circle, a goal, and the ball's dotted flight
  football: (
    <>
      <path d="M50,2v76" />
      <circle cx="50" cy="40" r="17" />
      <path d="M4,22h14v36H4" />
      <circle cx="50" cy="40" r="1.6" fill="currentColor" />
      <path d="M20,66c18,-30,44,-44,72,-50" strokeDasharray="3,5" />
      <circle cx="90" cy="16" r="4.5" fill="currentColor" fillOpacity=".25" />
    </>
  ),
};

function Caption({ card }: { card: ReelCardModel }) {
  return (
    <span className="cap">
      {card.before}
      <em>{card.em}</em>
      {card.after}
    </span>
  );
}

function Card({ card }: { card: ReelCardModel }) {
  if (card.dm)
    return (
      <a className="poster dm" href={card.href}>
        <span className="vh">{card.name}: </span>
        <img
          src={profile.avatar.small}
          alt=""
          width={300}
          height={300}
          loading="lazy"
          decoding="async"
        />
        <Caption card={card} />
      </a>
    );
  const doodle = DOODLES[card.slug];
  return (
    <a className="poster" href={card.href}>
      <span className="chip">{card.name}</span>
      <span className="vh">: </span>
      {doodle ? (
        <span className="doodle" aria-hidden="true">
          <svg
            viewBox="0 0 100 80"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            focusable="false"
          >
            <g filter="url(#ink)">{doodle}</g>
          </svg>
        </span>
      ) : null}
      <Caption card={card} />
    </a>
  );
}

export function Reels() {
  const creator = pageFor("creator");
  return (
    <section id="reels" className="reels" aria-labelledby="reels-h" data-js-stop="reels">
      <div className="sec-head">
        <h2 id="reels-h" className="sec-h">
          After hours, I make reels
        </h2>
        <a className="aside-link" href={creator.path}>
          All channels
        </a>
      </div>
      <div className="studio">
        {reelCards().map((c) => (
          <Card key={c.slug} card={c} />
        ))}
      </div>
    </section>
  );
}
