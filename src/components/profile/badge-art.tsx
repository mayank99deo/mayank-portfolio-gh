// The art on each achievement sticker: a 64 x 64 coloured-pencil disc, a motif drawn in ink (2 px, round caps) and, on
// two of them, a small ink chip. Disc colours are design v3 §3.1; nothing here is lime. Numbers printed on a sticker
// arrive as props taken from /content (a fact value, or the ordinal in a sentence); the art never types one itself.
import type { ReactNode } from "react";

const INK = "#141416";
const PAPER = "#FBFAF4";
const PENCIL = "#EFCFBB";
const RAIL = "#F3C02E";
const LEAF = "#3E8E41";
const NOFILL = { fill: "none" } as const;
const NOSTROKE = { stroke: "none" } as const;
const TEXT_FACE = "var(--font-text)";

export interface BadgeArtProps {
  /** Printed on the Big-O ring's chip: the fact's value. */
  chip?: string;
  /** Printed on the ticket and on the lab chip: the ordinal from the words that carry it. */
  ordinal?: { n: string; suffix: string };
}

export interface Art {
  disc: string;
  motif: (p: BadgeArtProps) => ReactNode;
  /** Draws the ink chip below the disc's right edge, with its text. */
  chip?: (p: BadgeArtProps) => string | undefined;
  /** Words printed in the motif itself (not on a chip). The badge's accessible name must include them (WCAG 2.5.3). */
  says?: (p: BadgeArtProps) => string | undefined;
}

/** Everything a sticker prints, for its accessible name: the motif's words, then the chip's. */
export function printedOn(art: Art, p: BadgeArtProps): string | undefined {
  return art.says?.(p) ?? art.chip?.(p);
}

export const ART: Record<string, Art> = {
  "High Yield": {
    disc: "#8A2435",
    motif: () => (
      <>
        <rect x="18" y="36" width="8" height="12" fill={PENCIL} />
        <rect x="28" y="27" width="8" height="21" fill={PAPER} />
        <rect x="38" y="40" width="8" height="8" fill={PENCIL} />
        <path d="M32 27V19" {...NOFILL} />
        <path d="M32 23C27.5 23 25 19.5 25 16C29 16 32 18.5 32 23Z" fill={LEAF} />
        <path d="M32 21C36.5 21 39 17.5 39 14C35 14 32 16.5 32 21Z" fill={LEAF} />
      </>
    ),
  },
  "Officially Impressed": {
    disc: "#F2A33A",
    motif: () => (
      <>
        <rect x="16" y="19" width="30" height="20" rx="2" fill={PAPER} />
        <path d="M32 39V45M26 45H38" {...NOFILL} />
        <path d="M31 34V27" {...NOFILL} />
        <path d="M31 30C28.3 30 26.8 27.9 26.8 25.8C29.2 25.8 31 27.3 31 30Z" fill={LEAF} />
        <path d="M31 28.8C33.7 28.8 35.2 26.7 35.2 24.6C32.8 24.6 31 26.1 31 28.8Z" fill={LEAF} />
        <path d="M48 17L51 14M49 21H53M45 15L46 11" {...NOFILL} />
      </>
    ),
  },
  "Ticket to Mesra": {
    disc: "#7DADF0",
    says: ({ ordinal }) => (ordinal ? `${ordinal.n}${ordinal.suffix}` : undefined),
    motif: ({ ordinal }) => (
      <>
        <rect x="13" y="23" width="38" height="18" rx="2.5" fill={PAPER} />
        <circle cx="13" cy="32" r="3" fill="#7DADF0" />
        <circle cx="51" cy="32" r="3" fill="#7DADF0" />
        <path d="M40 25V39" strokeDasharray="2 2" strokeWidth="1.5" {...NOFILL} />
        {ordinal ? (
          <>
            <text
              x="18.5"
              y="36.6"
              style={{ font: `800 12px ${TEXT_FACE}` }}
              fill={INK}
              {...NOSTROKE}
            >
              {ordinal.n}
            </text>
            <text
              x="33"
              y="31"
              style={{ font: `800 6px ${TEXT_FACE}` }}
              fill={INK}
              {...NOSTROKE}
            >
              {ordinal.suffix}
            </text>
          </>
        ) : null}
        <path
          d="M45.5 28.5L46.5 31L49 32L46.5 33L45.5 35.5L44.5 33L42 32L44.5 31Z"
          fill={INK}
          {...NOSTROKE}
        />
      </>
    ),
  },
  "Big-O Energy": {
    disc: INK,
    chip: ({ chip }) => chip,
    motif: () => (
      <>
        <circle cx="32" cy="32" r="12" stroke="#F08530" strokeWidth="5" {...NOFILL} />
        <polygon
          points="34,13 24,34 31,34 28,51 41,28 34,28 38,13"
          fill={PAPER}
          strokeWidth="1.5"
        />
      </>
    ),
  },
  "Bend It Like a Bot": {
    disc: "#5CCFBE",
    motif: () => (
      <>
        <rect x="10" y="37" width="15" height="8" rx="2" fill={PAPER} />
        <rect x="25" y="39.5" width="7" height="3" fill={INK} />
        <rect x="32" y="37" width="2.5" height="8" fill={INK} />
        <circle cx="43" cy="30" r="9" fill={PAPER} />
        <polygon points="43,26.4 46.42,28.89 45.12,32.91 40.88,32.91 39.58,28.89" fill={INK} />
        <path
          d="M43 26.4V21M46.42 28.89L51.56 27.22M45.12 32.91L48.29 37.28M40.88 32.91L37.71 37.28M39.58 28.89L34.44 27.22"
          strokeWidth="1.5"
          {...NOFILL}
        />
        <path d="M14 30Q24 17 34 25" strokeDasharray="2 2.5" strokeWidth="1.6" {...NOFILL} />
      </>
    ),
  },
  Liftoff: {
    disc: "#F48CB6",
    motif: () => (
      <>
        <polygon points="27,18 27,40 45,29" fill={PAPER} />
        <path d="M19 24H24M16 29H23M19 34H24" {...NOFILL} />
        <circle cx="22" cy="47" r="1.6" fill={INK} {...NOSTROKE} />
        <circle cx="27" cy="49.5" r="1.6" fill={INK} {...NOSTROKE} />
        <circle cx="32" cy="50.5" r="1.6" fill={INK} {...NOSTROKE} />
        <circle cx="37" cy="49.5" r="1.6" fill={INK} {...NOSTROKE} />
        <circle cx="42" cy="47" r="1.6" fill={PAPER} {...NOSTROKE} />
      </>
    ),
  },
  // A kraft disc: a paper cloud, an ink sun behind it and three strokes of ink rain.
  "Child Scientist": {
    disc: "#B98C5E",
    motif: () => (
      <>
        <circle cx="46" cy="20" r="5" fill={INK} />
        <path d="M46 10.5V12.5M55.5 20H53.5M52.7 13.3L51.3 14.7M39.3 13.3L40.7 14.7" {...NOFILL} />
        <path
          d="M19 38A5.5 5.5 0 0 1 19.5 27A8 8 0 0 1 35 25A6.5 6.5 0 0 1 44 31.5A3.2 3.2 0 0 1 44 38Z"
          fill={PAPER}
        />
        <path d="M24 43L22 48M31 43L29 48M38 43L36 48" {...NOFILL} />
      </>
    ),
  },
  // A pencil disc: an ink horseshoe magnet with paper tips; the "1st" chip is yellow on ink.
  "Top of the Lab": {
    disc: PENCIL,
    chip: ({ ordinal }) => (ordinal ? `${ordinal.n}${ordinal.suffix}` : undefined),
    motif: () => (
      <>
        <path
          d="M20 20V30A12 12 0 0 0 44 30V20"
          stroke={INK}
          strokeWidth="9"
          strokeLinecap="butt"
          {...NOFILL}
        />
        <rect x="15.5" y="14" width="9" height="9" fill={PAPER} />
        <rect x="39.5" y="14" width="9" height="9" fill={PAPER} />
      </>
    ),
  },
};

/** The ink chip, drawn over the disc's lower right, outside the disc's clip. */
export function Chip({ text }: { text: string }) {
  return (
    <>
      <rect x="38" y="47" width="24" height="14" rx="7" fill={INK} stroke={PAPER} strokeWidth="1.5" />
      <text
        x="50"
        y="56.8"
        textAnchor="middle"
        style={{ font: `800 8px ${TEXT_FACE}` }}
        fill={RAIL}
      >
        {text}
      </text>
    </>
  );
}
