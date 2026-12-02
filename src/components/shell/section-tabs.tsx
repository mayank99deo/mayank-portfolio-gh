// In-page section links for a long page (a repo's README, How it works, Before → after …). Plain #id links that work
// without script; the first is marked as the current location on the server and the section-spy island moves the mark.
import { Octicon } from "./icons";
import type { OcticonName } from "./icons";

export type SectionTab = {
  id: string;
  label: string;
  icon: OcticonName;
  count?: number;
};

export function SectionTabs({
  tabs,
  label,
}: {
  tabs: SectionTab[];
  label: string;
}) {
  return (
    <nav className="stabs" aria-label={label} data-js-spy>
      {tabs.map((t, i) => (
        <a
          key={t.id}
          className="stab"
          href={`#${t.id}`}
          aria-current={i === 0 ? "location" : undefined}
        >
          <Octicon name={t.icon} />
          {t.label}
          {t.count !== undefined ? (
            <>
              {" "}
              <span className="counter">{t.count}</span>
            </>
          ) : null}
        </a>
      ))}
    </nav>
  );
}
