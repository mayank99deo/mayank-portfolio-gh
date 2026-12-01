// "Mayank" closes every page, as it closes his reels: Montserrat 900 set as outlines (OFL; THIRD_PARTY_NOTICES.md), so
// no font is loaded for one word. The band keeps a 28 px gutter on every side for the border ticker (Task 11), so
// the "y" is never cropped. page-behaviour types the letters on once per view and rests the word at a 16% ghost;
// without JS, or under reduced motion, the word simply sits at full strength.
import type { CSSProperties } from "react";
import { copy } from "@content/site";
import { Ticker } from "./ticker";

// One outline per letter, in reading order: M, a, y, a, n, k. The viewBox leaves room under the "y"; its numbers are
// comma-separated so the identifier scan never reads them as a phone number.
const LETTERS = [
  "M57 0L57 -700L251 -700L531 -243L429 -243L701 -700L895 -700L897 0L682 0L680 -376L714 -376L528 -63L424 -63L230 -376L272 -376L272 0L57 0Z",
  "M1290 0L1290 -97L1274 -123L1274 -307Q1274 -347 1250 -368Q1225 -389 1170 -389Q1133 -389 1095 -378Q1057 -366 1030 -346L958 -495Q1006 -525 1073 -541Q1140 -557 1204 -557Q1345 -557 1422 -494Q1500 -431 1500 -294L1500 0L1290 0ZM1135 10Q1068 10 1023 -13Q978 -36 955 -74Q932 -113 932 -160Q932 -213 959 -250Q986 -287 1042 -306Q1097 -325 1182 -325L1296 -325L1296 -216L1218 -216Q1182 -216 1166 -204Q1149 -193 1149 -170Q1149 -151 1164 -138Q1178 -126 1203 -126Q1226 -126 1246 -138Q1265 -151 1274 -178L1303 -111Q1290 -50 1248 -20Q1206 10 1135 10Z",
  "M1673 204Q1628 204 1582 190Q1535 177 1507 155L1582 0Q1599 13 1620 21Q1642 29 1662 29Q1692 29 1708 16Q1724 4 1734 -21L1757 -79L1773 -101L1948 -547L2162 -547L1937 11Q1907 86 1868 128Q1828 170 1780 187Q1731 204 1673 204ZM1726 25L1488 -547L1720 -547L1884 -121L1726 25Z",
  "M2483 0L2483 -97L2467 -123L2467 -307Q2467 -347 2442 -368Q2418 -389 2363 -389Q2326 -389 2288 -378Q2250 -366 2223 -346L2151 -495Q2199 -525 2266 -541Q2333 -557 2397 -557Q2538 -557 2616 -494Q2693 -431 2693 -294L2693 0L2483 0ZM2328 10Q2261 10 2216 -13Q2171 -36 2148 -74Q2125 -113 2125 -160Q2125 -213 2152 -250Q2179 -287 2234 -306Q2290 -325 2375 -325L2489 -325L2489 -216L2411 -216Q2375 -216 2358 -204Q2342 -193 2342 -170Q2342 -151 2356 -138Q2371 -126 2396 -126Q2419 -126 2438 -138Q2458 -151 2467 -178L2496 -111Q2483 -50 2441 -20Q2399 10 2328 10Z",
  "M2746 0L2746 -547L2961 -547L2961 -387L2918 -433Q2950 -495 3004 -526Q3059 -557 3126 -557Q3189 -557 3240 -532Q3291 -506 3320 -452Q3350 -398 3350 -312L3350 0L3124 0L3124 -273Q3124 -324 3106 -346Q3088 -367 3057 -367Q3034 -367 3014 -356Q2995 -346 2984 -322Q2972 -298 2972 -257L2972 0L2746 0Z",
  "M3592 -90L3597 -356L3786 -547L4053 -547L3803 -285L3690 -194L3592 -90ZM3403 0L3403 -742L3629 -742L3629 0L3403 0ZM3798 0L3648 -190L3787 -361L4071 0L3798 0Z",
];

export function Signoff() {
  return (
    <div className="signoff" data-js-signoff>
      <div className="signoff-in">
        <svg
          className="word"
          viewBox="40,-760,4050,990"
          role="img"
          aria-label={copy.signoff.word}
        >
          {LETTERS.map((d, i) => (
            <path key={i} d={d} style={{ "--i": i } as CSSProperties} />
          ))}
        </svg>
      </div>
      <Ticker />
    </div>
  );
}
