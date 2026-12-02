// The head of a repository page: breadcrumbs, the name with its state label (an LED when it is live), an optional
// "Built for …" line, actions on the right, then the section tabs.
import type { ReactNode } from "react";
import { Octicon } from "./icons";
import type { OcticonName } from "./icons";
import { Crumbs } from "./page-head";
import type { Crumb } from "./page-head";
import { SectionTabs } from "./section-tabs";
import type { SectionTab } from "./section-tabs";

export function RepoHeader({
  crumbs,
  name,
  icon,
  label,
  line,
  actions,
  tabs,
}: {
  crumbs: Crumb[];
  name: string;
  icon: OcticonName;
  label: { text: string; live: boolean };
  line?: ReactNode;
  actions?: ReactNode;
  tabs: SectionTab[];
}) {
  return (
    <header className="repo-head">
      <div className="wrap">
        <Crumbs crumbs={crumbs} />
        <div className="repo-title">
          <h1>
            <Octicon name={icon} />
            <span className="repo-name">{name}</span>
            <span className={label.live ? "pin-label live" : "pin-label"}>
              {label.text}
            </span>
          </h1>
          {actions ? <div className="repo-actions">{actions}</div> : null}
        </div>
        {line ? <p className="repo-line">{line}</p> : null}
        <SectionTabs tabs={tabs} label="Project sections" />
      </div>
    </header>
  );
}
