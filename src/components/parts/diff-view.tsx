// A before → after change as a diff: "before" lines struck in coral, "after" lines underlined in yellow. A native
// radio pair switches Unified / Split through CSS (:has), so it needs no script; below a 640 px container it is
// always unified. Line numbers and the − / + markers are drawn by CSS and not read out; the visually hidden
// headings and "n lines added, m removed" say it in words.
import { Octicon } from "@/components/shell/icons";
import { FactChips } from "./fact-chips";
import type { Diff } from "../../../content/schema";

export function DiffView({ diff, id }: { diff: Diff; id: string }) {
  const added = diff.after.length;
  const removed = diff.before.length;
  const name = `dv-${id}`;
  return (
    <figure className="dv" aria-label={`Before and after: ${diff.file}`}>
      <div className="dv-head">
        <span className="dv-file">
          <Octicon name="file" />
          {diff.file}
        </span>
        <span className="dv-count">
          <span aria-hidden="true">
            +{added} −{removed}
          </span>
          <span className="vh">
            {added} lines added, {removed} removed
          </span>
        </span>
        <fieldset className="dv-mode">
          <legend className="vh">Diff layout</legend>
          <input
            className="dv-r"
            type="radio"
            name={name}
            id={`${name}-u`}
            value="unified"
            defaultChecked
          />
          <label htmlFor={`${name}-u`}>Unified</label>
          <input
            className="dv-r dv-r-split"
            type="radio"
            name={name}
            id={`${name}-s`}
            value="split"
          />
          <label htmlFor={`${name}-s`}>Split</label>
        </fieldset>
      </div>
      <div className="dv-body">
        <section className="dv-side dv-before">
          <h4 className="vh">Before</h4>
          <ol>
            {diff.before.map((line, i) => (
              <li key={i}>
                <del>{line}</del>
              </li>
            ))}
          </ol>
        </section>
        <section className="dv-side dv-after">
          <h4 className="vh">After</h4>
          <ol>
            {diff.after.map((line, i) => (
              <li key={i}>
                <ins>{line}</ins>
              </li>
            ))}
          </ol>
        </section>
      </div>
      {diff.facts?.length ? <FactChips ids={diff.facts} /> : null}
    </figure>
  );
}
