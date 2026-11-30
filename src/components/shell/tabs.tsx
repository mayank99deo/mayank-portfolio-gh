// The profile UnderlineNav. The current tab carries the pencil stroke; Work shows its count from /content.
import { TABS, pageFor } from "@/lib/routes";
import type { PageKey } from "@/lib/routes";
import { Octicon } from "./icons";
import type { OcticonName } from "./icons";

const ICON: Record<(typeof TABS)[number], OcticonName> = {
  overview: "book",
  work: "repo",
  creator: "play",
  now: "board",
  about: "file",
};

export function Tabs({
  current,
  workCount,
}: {
  current: PageKey;
  workCount: number;
}) {
  return (
    <div className="tabs">
      <div className="wrap">
        <nav aria-label="Profile">
          {TABS.map((key) => {
            const page = pageFor(key);
            return (
              <a
                key={key}
                className="tab"
                href={page.path}
                aria-current={key === current ? "page" : undefined}
              >
                <Octicon name={ICON[key]} />
                {page.label}
                {key === "work" ? (
                  <>
                    {" "}
                    <span className="counter">{workCount}</span>
                  </>
                ) : null}
              </a>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
