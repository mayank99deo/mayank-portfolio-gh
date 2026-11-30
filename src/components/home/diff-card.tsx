// "Before → after" on a pinned card: a native <details>, so it opens with Enter or Space and needs no script. Open, it
// overlays the card with the change as a unified diff (v3 §5.8): the "before" line struck in coral, the "after" line
// underlined in marker yellow, line numbers from a CSS counter. The card keeps its height, so nothing around it moves.
// The summary reads "Back" while open. Each name ends in the card's name, so six of them are told apart; the visible
// words come first, so the accessible name still contains them (WCAG 2.5.3).
import { ArrowIcon, Octicon } from "@/components/shell/icons";
import type { CardModel } from "@/lib/cards";

export function DiffCard({
  name,
  diff,
}: {
  name: string;
  diff: NonNullable<CardModel["diff"]>;
}) {
  return (
    <details className="pin-diff">
      <summary className="pin-diffbtn">
        <span className="when-closed">
          Before <ArrowIcon /> after<span className="vh"> for {name}</span>
        </span>
        <span className="when-open">
          Back<span className="vh"> to {name}</span>
        </span>
      </summary>
      <div className="pin-dbody">
        <p className="pin-dfile">
          <Octicon name="file" />
          {diff.file}
        </p>
        <div className="pin-drows">
          {diff.before.map((line) => (
            <p key={line} className="pin-drow">
              <span className="sign minus" aria-hidden="true">
                −
              </span>
              <del>
                <span className="vh">Before: </span>
                <span>{line}</span>
              </del>
            </p>
          ))}
          {diff.after.map((line) => (
            <p key={line} className="pin-drow">
              <span className="sign plus" aria-hidden="true">
                +
              </span>
              <ins>
                <span className="vh">After: </span>
                <span>{line}</span>
              </ins>
            </p>
          ))}
        </div>
      </div>
    </details>
  );
}
