// #channels: one folder row per channel (its slug is the row's id, so Home's /creator#knowai links land), then the
// local collaborations row. No links: none are approved yet.
import { pages } from "@content/pages";
import { profile } from "@content/site";
import { studioPage } from "@/lib/studio";
import { FactChips } from "@/components/parts/fact-chips";
import { Octicon } from "@/components/shell/icons";

const STATUS = {
  live: "Live",
  pilot: "Pilot",
  "in-progress": "In progress",
  archived: "Archived",
} as const;

export function Channels() {
  const { channels } = studioPage();
  return (
    <section id="channels" className="cr-sec" aria-labelledby="channels-h">
      <h2 id="channels-h" className="sec-h">
        Channels
      </h2>
      <ul className="folders">
        {channels.map((c) => (
          <li key={c.slug} id={c.slug} className="folder">
            <span className="folder-ico" aria-hidden="true">
              {c.dm ? (
                <img
                  className="face-crop"
                  src={profile.avatar.face}
                  alt=""
                  width={32}
                  height={32}
                  loading="lazy"
                  decoding="async"
                />
              ) : (
                <Octicon name="folder" />
              )}
            </span>
            <div className="folder-body">
              <h3>{c.name}</h3>
              <p>{c.blurb}</p>
              {c.chip ? <FactChips ids={[c.chip]} /> : null}
            </div>
            {c.status ? (
              <span
                className={
                  c.status === "live" ? "pin-label live" : "pin-label"
                }
              >
                {STATUS[c.status]}
              </span>
            ) : null}
          </li>
        ))}
        <li id="collabs" className="folder">
          <span className="folder-ico" aria-hidden="true">
            <Octicon name="folder" />
          </span>
          <div className="folder-body">
            <h3>Local collaborations</h3>
            <p>{pages.creator.collabs}</p>
          </div>
        </li>
      </ul>
    </section>
  );
}
