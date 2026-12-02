// Ideas: the open issues, as rows with their labels. Labels are neutral; the number is an identifier, not a count.
import { Octicon } from "@/components/shell/icons";
import type { Issue } from "../../../content/schema";

export function Ideas({ issues }: { issues: Issue[] }) {
  const open = issues.filter((i) => i.state === "open");
  return (
    <section id="ideas" className="repo-sec" aria-labelledby="ideas-h">
      <h2 id="ideas-h" className="sec-h">
        <Octicon name="issue" />
        Ideas <span className="counter">{open.length}</span>
      </h2>
      <ul className="issues">
        {open.map((i) => (
          <li key={i.n} className="issue">
            <Octicon name="issue" className="ico issue-ico" />
            <span className="issue-title">{i.title}</span>
            {i.labels?.length ? (
              <span className="issue-labels">
                {i.labels.map((l) => (
                  <span key={l.name} className="topic">
                    {l.name}
                  </span>
                ))}
              </span>
            ) : null}
            <span className="issue-n">#{i.n}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
