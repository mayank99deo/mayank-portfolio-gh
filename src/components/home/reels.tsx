// "After hours, I make reels": four cardboard mock-ups in his reel grammar (design v3 §5.6; spec §5.10). Honest
// placeholders until his reel links arrive: no embeds and no posters. Each kraft card has its channel's chip, a black
// marker doodle (with the ink wobble) and the caption plate with one rail-yellow word. The last card is his wall: the
// Digital Mayank sticker on lime, whose caption carries the page's one hot-lime word. Cards are 4:5 (spec §5.10).
import type { ReactNode } from "react";
import { profile } from "@content/site";
import { reelCards } from "@/lib/home";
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
  // a car side-on: body, cabin and two wheels on the road
  "car-page": (
    <>
      <path d="M6,52c0,-8,8,-10,14,-12l12,-14c3,-3,6,-4,10,-4h20c5,0,8,2,11,6l8,10c6,1,12,3,12,10v4H6Z" />
      <path d="M34,26l-8,14h42l-8,-14" />
      <circle cx="28" cy="58" r="8" fill="currentColor" fillOpacity=".25" />
      <circle cx="74" cy="58" r="8" fill="currentColor" fillOpacity=".25" />
      <path d="M2,72h96" strokeWidth="1.4" />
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

type Caption = { before: string; em: string; after: string };

function CaptionPlate({ caption }: { caption: Caption }) {
  return (
    <span className="cap">
      {caption.before}
      <em>{caption.em}</em>
      {caption.after}
    </span>
  );
}

/** The channel whose tile is his wall: the sticker on lime. */
const DM = "digital-mayank";

/** One kraft mock-up (or, for Digital Mayank, the lime wall tile). The caption plate is optional. */
export function ReelMock({
  slug,
  name,
  caption,
  href,
}: {
  slug: string;
  name: string;
  caption?: Caption;
  href: string;
}) {
  if (slug === DM)
    return (
      <a className="poster dm" href={href}>
        <span className="vh">{name}: </span>
        <img
          src={profile.avatar.small}
          alt=""
          width={300}
          height={300}
          loading="lazy"
          decoding="async"
        />
        {caption ? <CaptionPlate caption={caption} /> : null}
      </a>
    );
  const doodle = DOODLES[slug];
  return (
    <a className="poster" href={href}>
      <span className="chip">{name}</span>
      {caption ? <span className="vh">: </span> : null}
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
      {caption ? <CaptionPlate caption={caption} /> : null}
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
          <ReelMock
            key={c.slug}
            slug={c.slug}
            name={c.name}
            caption={{ before: c.before, em: c.em, after: c.after }}
            href={c.href}
          />
        ))}
      </div>
    </section>
  );
}
