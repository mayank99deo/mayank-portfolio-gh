// The README: one sheet of drawing paper (design v3: repo README = .sheet). A case study (MDX) when the project has
// one; otherwise it is built from the project's own content: the one-liner as the lead, the problem, what I built
// and who it was built for.
import type { ComponentType } from "react";
import { Octicon } from "@/components/shell/icons";
import type { Project } from "../../../content/schema";

function FromContent({ project: p }: { project: Project }) {
  return (
    <>
      <p className="rd-lead">{p.oneLiner}</p>
      {p.problem ? (
        <>
          <h3 className="rd-h">The problem</h3>
          <p className="rd-p">{p.problem}</p>
        </>
      ) : null}
      <h3 className="rd-h">What I built</h3>
      <ul className="rd-ul">
        {p.built.map((b) => (
          <li key={b}>{b}</li>
        ))}
      </ul>
      {p.builtFor ? (
        <p className="rd-p rd-for">Built for {p.builtFor}.</p>
      ) : null}
    </>
  );
}

export function Readme({
  project,
  Doc,
}: {
  project: Project;
  Doc?: ComponentType;
}) {
  return (
    <section id="readme" className="repo-sec" aria-labelledby="readme-h">
      <article className="sheet rd">
        <header className="sheet-head">
          <Octicon name="book" />
          <h2 id="readme-h" className="rd-name">
            README.md
          </h2>
        </header>
        <div className="rd-body">
          {Doc ? <Doc /> : <FromContent project={project} />}
        </div>
      </article>
    </section>
  );
}
