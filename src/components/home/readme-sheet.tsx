// The README: one sheet of drawing paper, the first thing on the right (design v3 §2.1, §5.2–5.4; spec §5.10).
//   head      book icon, "mayank / README.md" and keynote 1;
//   commit    GitHub's latest-commit line: his face, "mayank", one of the one-liners. All of them are in the HTML; the
//             head script picks one per visit (html[data-quip]) and CSS shows only that one, the first without JS;
//   headline  the h2, with the page's one red-pen strike and its one yellow highlighter;
//   lead      what he does, then where he is from, in bold;
//   start     his note in ballpoint, a hand-drawn arrow and the three links.
import { copy, profile } from "@content/site";
import { headlineParts } from "@/lib/sentences";
import { Octicon } from "@/components/shell/icons";
import { Keynote, NoteSlip } from "./keynote";

function Headline() {
  const { title, strike, highlight } = copy.heroB;
  return (
    <h2 id="readme-h" className="hero">
      {headlineParts(title, strike, highlight).map((part, i) => {
        const runs = part.runs.map((r, j) =>
          r.mark ? (
            <span key={j} className={r.mark === "strike" ? "strike" : "hl"}>
              {r.text}
            </span>
          ) : (
            r.text
          ),
        );
        return part.quote ? (
          <span key={i} className="q">
            {runs}
          </span>
        ) : (
          runs
        );
      })}
    </h2>
  );
}

/** His arrow from the note to the links, in the same ballpoint. */
function HandArrow() {
  return (
    <svg
      className="hand-arrow"
      viewBox="0 0 34 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M2 12C10 6 19 5 30 9" />
      <path d="M24.5 4.8 30.6 9.2 24 12.6" />
    </svg>
  );
}

export function ReadmeSheet() {
  const { body, from, quips } = copy.heroB;
  return (
    <article className="sheet" aria-labelledby="readme-h" data-js-stop="readme">
      <header className="sheet-head">
        <Octicon name="book" />
        <span>
          {profile.slug} / <b>README.md</b>
        </span>
        <Keynote anchorId="readme" n={1} />
      </header>
      <div className="commit">
        <span className="face" aria-hidden="true">
          <img
            src={profile.avatar.face}
            alt=""
            width={20}
            height={20}
            decoding="async"
          />
        </span>
        <b>{profile.slug}</b>
        <ul className="quips">
          {quips.map((q) => (
            <li key={q}>{q}</li>
          ))}
        </ul>
      </div>
      <div className="sheet-body">
        <NoteSlip anchorId="readme" />
        <Headline />
        <p className="lead">
          {body} <b>{from}</b>
        </p>
        <nav className="start" aria-label="Where to start">
          <span className="note">{copy.start.label}</span>
          <HandArrow />
          {copy.start.links.map((l) => (
            <a key={l.href} href={l.href}>
              {l.label}
            </a>
          ))}
        </nav>
      </div>
    </article>
  );
}
