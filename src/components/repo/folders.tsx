// The Tools section of a capability-only page: one folder per tool, each with its one-liner, what it does, its
// pipeline and its before → after. Diagrams only: no screenshots, video or embeds of any kind.
import { Octicon } from "@/components/shell/icons";
import { shownLinks } from "@/lib/github";
import { DiffView } from "@/components/parts/diff-view";
import { Pipeline } from "@/components/parts/pipeline";
import type { Project } from "../../../content/schema";

export function Folders({ folders }: { folders: Project[] }) {
  return (
    <section id="tools" className="repo-sec" aria-labelledby="tools-h">
      <h2 id="tools-h" className="sec-h">
        <Octicon name="folder" />
        Tools
      </h2>
      <div className="folders">
        {folders.map((f) => {
          const id = f.repo.name;
          const demo = shownLinks(f.links).find((l) => l.kind === "demo");
          return (
            <article
              key={f.slug}
              id={id}
              className="folder"
              aria-labelledby={`${id}-h`}
            >
              <header className="folder-head">
                <Octicon name="folder" />
                <h3 id={`${id}-h`}>{f.title}</h3>
                <span className="folder-path">{id}/</span>
              </header>
              <p className="folder-line">{f.oneLiner}</p>
              <ul className="folder-built">
                {f.built.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
              {f.actions?.map((w) => (
                <Pipeline key={w.file} workflow={w} />
              ))}
              {f.diffs?.map((d, i) => (
                <DiffView key={d.file} diff={d} id={`${id}-${i}`} />
              ))}
              {demo ? (
                <a
                  className="btn folder-demo"
                  href={demo.href}
                  target="_blank"
                  rel="noopener"
                >
                  {demo.label}
                  <Octicon name="external" />
                </a>
              ) : null}
            </article>
          );
        })}
      </div>
    </section>
  );
}
