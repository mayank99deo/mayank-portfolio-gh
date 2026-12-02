// The About side of a repo page: what it is, its links, its stack (or topics), the facts about it, and its numbers
// as chips. Above the README on phones, as a compact plate; on the right from tablet width up.
import { Octicon } from "@/components/shell/icons";
import { TrackTag } from "@/components/shell/track-tag";
import { FactChips } from "@/components/parts/fact-chips";
import type { RepoPage } from "@/lib/repo";

export function AboutSide({ page }: { page: RepoPage }) {
  const { side, project } = page;
  return (
    <aside className="repo-side" aria-labelledby="about-h">
      <h2 id="about-h" className="rs-h">
        About
      </h2>
      <p className="rs-about">{side.about}</p>
      {side.links.length ? (
        <ul className="rs-links">
          {side.links.map((l) => (
            <li key={l.href}>
              <a href={l.href} target="_blank" rel="noopener">
                <Octicon name="link" />
                {l.label}
              </a>
            </li>
          ))}
        </ul>
      ) : null}
      {side.topics.length ? (
        <ul className="topics" aria-label="Topics">
          {side.topics.map((t) => (
            <li key={t}>
              <span className="topic">{t}</span>
            </li>
          ))}
        </ul>
      ) : null}
      <dl className="rs-rows">
        {side.rows.map((r) => (
          <div key={r.label}>
            <dt>{r.label}</dt>
            <dd>
              {r.label === "Tracks"
                ? project.tracks.map((t) => <TrackTag key={t} track={t} />)
                : r.value}
            </dd>
          </div>
        ))}
      </dl>
      {side.outcomes.length ? (
        <div className="rs-out">
          <h3 className="rs-h3">Outcomes</h3>
          <FactChips ids={side.outcomes} />
        </div>
      ) : null}
    </aside>
  );
}
