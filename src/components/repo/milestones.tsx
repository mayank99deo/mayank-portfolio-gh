// Milestones: the releases, newest first, the latest one labelled.
import { Octicon } from "@/components/shell/icons";
import { whenLabel } from "@/lib/dates";
import type { Release } from "../../../content/schema";

export function Milestones({ releases }: { releases: Release[] }) {
  const sorted = [...releases].sort((a, b) => b.date.localeCompare(a.date));
  return (
    <section
      id="milestones"
      className="repo-sec"
      aria-labelledby="milestones-h"
    >
      <h2 id="milestones-h" className="sec-h">
        <Octicon name="milestone" />
        Milestones
      </h2>
      <ol className="releases">
        {sorted.map((r) => (
          <li key={r.tag} className="release">
            <p className="rel-meta">
              <time dateTime={r.date}>{whenLabel(r.date)}</time>
              <span className="rel-tag">
                <Octicon name="tag" />
                {r.tag}
              </span>
            </p>
            <div className="rel-body">
              <h3>
                {r.name}
                {r.kind === "latest" ? (
                  <span className="pin-label">Latest</span>
                ) : null}
              </h3>
              {r.notes.length ? (
                <ul>
                  {r.notes.map((n) => (
                    <li key={n}>{n}</li>
                  ))}
                </ul>
              ) : null}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
