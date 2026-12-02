// The foot of a repo page: the previous and next projects, in the order of the work list.
import { ArrowIcon } from "@/components/shell/icons";
import type { RepoPage } from "@/lib/repo";

export function PrevNext({ prev, next }: Pick<RepoPage, "prev" | "next">) {
  if (!prev && !next) return null;
  return (
    <nav className="prevnext" aria-label="More projects">
      {prev ? (
        <a className="pn pn-prev" href={`/work/${prev.slug}`}>
          <span className="pn-k">
            <ArrowIcon className="arr pn-back" />
            Previous
          </span>
          <span className="pn-n">{prev.name}</span>
        </a>
      ) : null}
      {next ? (
        <a className="pn pn-next" href={`/work/${next.slug}`}>
          <span className="pn-k">
            Next
            <ArrowIcon />
          </span>
          <span className="pn-n">{next.name}</span>
        </a>
      ) : null}
    </nav>
  );
}
