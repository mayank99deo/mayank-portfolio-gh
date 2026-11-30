import type { Metadata } from "next";
import { getTopLevelProjects } from "@/lib/content";
import { pagePaths } from "@/lib/routes";
import { sheetFor } from "@/lib/sheets";
import {
  NotFoundHint,
  SearchSiteButton,
} from "@/components/islands/not-found-hint";
import { SiteFooter } from "@/components/shell/site-footer";
import { Sticker } from "@/components/shell/sticker";

export const metadata: Metadata = { title: sheetFor("not-found").title };

/** main, with a branch that leaves it and stops at a red-pen cross. Desktop has four commits, phones three. */
function Branch({ wide }: { wide: boolean }) {
  const w = wide ? 560 : 320;
  const nodes = wide ? [80, 190, 300, 410] : [70, 160, 250];
  const from = wide ? nodes[2] : nodes[0];
  const end = from + 56;
  const cross = end + 52;
  return (
    <svg
      className={`nf-branch ${wide ? "wide" : "narrow"}`}
      viewBox={`0 0 ${w} 124`}
      width={w}
      height={124}
      aria-hidden="true"
      focusable="false"
    >
      <text className="nf-label" x="0" y="30">
        main
      </text>
      <path className="nf-main" d={`M44,26H${w}`} />
      {/* commas between coordinates, so no run of numbers reads as a phone number to the identifier scan */}
      <path
        className="nf-detour"
        d={`M${from},26C${from},64,${from + 18},96,${end},96H${cross - 12}`}
      />
      {nodes.map((x) => (
        <circle key={x} className="nf-node" cx={x} cy="26" r="6" />
      ))}
      <circle className="nf-node off" cx={end} cy="96" r="6" />
      <g className="nf-cross" transform={`translate(${cross} 96)`}>
        <path d="M-7.5 -8.2C-3.6 -3.4 2.4 3.1 7.8 8.4" />
        <path d="M7.2 -7.6C2.1 -3.2 -2.6 2.6 -7.9 7.9" />
      </g>
      <text className="nf-here" x={cross + 18} y="102">
        you are here
      </text>
    </svg>
  );
}

export default function NotFound() {
  const routes = [
    ...pagePaths(),
    ...getTopLevelProjects().map((p) => `/work/${p.slug}`),
  ];
  return (
    <>
      <main id="main" className="nf">
        <div className="wrap nf-grid">
          <div className="nf-draw">
            <Branch wide />
            <Branch wide={false} />
          </div>
          <div className="nf-sticker">
            <Sticker />
          </div>
          <div className="nf-copy">
            <h1>
              This page took a different <span className="strike">route</span>.
            </h1>
            <NotFoundHint routes={routes} />
            <div className="nf-actions">
              <a className="btn btn-paper" href="/">
                Back to the profile
              </a>
              <SearchSiteButton />
            </div>
          </div>
        </div>
      </main>
      <SiteFooter sheet="not-found" />
    </>
  );
}
