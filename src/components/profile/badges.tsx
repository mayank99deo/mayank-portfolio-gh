// Eight achievement stickers, two rows of four: 64 px buttons with a paper rim. A click opens one shared paper slip
// (page-behaviour.tsx wires it): the badge's words are rendered here, hidden, and the island copies the chosen set into
// the slip. Without JS the stickers are plain pictures with their names.
import { achievements } from "@content/achievements";
import { getFact } from "@/lib/content";
import { badgeName, ordinalIn } from "@/lib/badge-facts";
import { Face } from "./face";
import { ART, Chip, printedOn } from "./badge-art";
import type { Art, BadgeArtProps } from "./badge-art";

const FALLBACK: Art = { disc: "#8F8576", motif: () => null };

function artProps(a: (typeof achievements)[number]): BadgeArtProps {
  const value = a.fact ? getFact(a.fact).value : undefined;
  return {
    chip: value,
    ordinal: ordinalIn(value ?? "") ?? ordinalIn(a.detail),
  };
}

export function Badges() {
  return (
    <>
      {/* ink wobble: makes the small line art look hand-inked; only ever used on the badges */}
      <svg width="0" height="0" className="defs" aria-hidden="true" focusable="false">
        <filter id="ink" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="2" seed="11" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="1.8" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      <div className="badges" data-js-badges>
        {achievements.map((a, i) => {
          const art = ART[a.badge] ?? FALLBACK;
          const props = artProps(a);
          const chip = art.chip?.(props);
          return (
            <button
              key={a.id}
              className="badge"
              type="button"
              data-js-badge={a.id}
              aria-expanded="false"
              aria-controls="badge-slip"
              aria-label={badgeName(
                a.badge,
                a.title,
                printedOn(art, props),
                a.fact ? getFact(a.fact).value : undefined,
              )}
            >
              <svg viewBox="0 0 64 64" aria-hidden="true">
                <circle cx="32" cy="32" r="31" fill="#FBFAF4" />
                <clipPath id={`bd${i}`}>
                  <circle cx="32" cy="32" r="26.5" />
                </clipPath>
                <g filter="url(#ink)">
                  <circle cx="32" cy="32" r="27.5" fill={art.disc} stroke="#141416" strokeWidth="2" />
                  <g
                    clipPath={`url(#bd${i})`}
                    stroke="#141416"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    {art.motif(props)}
                  </g>
                </g>
                <path
                  d="M12.5 25A20.5 20.5 0 0 1 27 11.8"
                  fill="none"
                  stroke="#fff"
                  strokeOpacity=".6"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                {chip ? <Chip text={chip} /> : null}
              </svg>
            </button>
          );
        })}
      </div>
      {/* The announcer is never hidden, so a screen reader hears what is written into it; the slip itself may come and go. */}
      <p className="vh" role="status" data-js-announce />
      <div className="slip badge-slip" id="badge-slip" hidden>
        <Face />
        <p data-js-slip-text />
        <span className="sig">— Mayank</span>
      </div>
      {/* the words each sticker opens with: copied into the slip, never shown here */}
      <div hidden>
        {achievements.map((a) => {
          const value = a.fact ? getFact(a.fact).value : undefined;
          const repeated =
            !value ||
            `${a.title} ${a.detail}`.toLowerCase().includes(value.toLowerCase());
          return (
            <div key={a.id} data-js-badge-body={a.id}>
              <b>{a.badge}</b>
              <span className="slip-title">{a.title}</span>
              {repeated ? null : <span className="slip-fact">{value}</span>}
              <span className="slip-detail">{a.detail}</span>
            </div>
          );
        })}
      </div>
    </>
  );
}
