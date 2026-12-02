// The profile column: his sticker, name and handle, where he works, a line about him, Say hi, and (open on a desk,
// folded on a phone) the facts, achievements and channels. Everything here is server-rendered; the clock, the badge
// slip and the fold on phones are wired by the page-behaviour island.
import { copy, profile } from "@content/site";
import { currentRole } from "@/lib/content";
import { shownLinks } from "@/lib/github";
import { MORE_SCRIPT } from "@/lib/more-script";
import { pageFor } from "@/lib/routes";
import { ChevronIcon, Octicon } from "@/components/shell/icons";
import type { OcticonName } from "@/components/shell/icons";
import { Avatar } from "./avatar";
import { Badges } from "./badges";
import { ChannelsLine } from "./channels-line";
import { StatusPill } from "./status-pill";
import { JourneyTicket } from "@/components/home/journey-ticket";

// UI labels for the two profile links: the words on the page, not claims about him.
const LINK_LABEL: Record<string, string> = { GitHub: "Code on GitHub" };

function Row({
  icon,
  children,
}: {
  icon: OcticonName;
  children: React.ReactNode;
}) {
  return (
    <li>
      <Octicon name={icon} />
      {children}
    </li>
  );
}

export function ProfileSidebar() {
  const say = pageFor("contact");
  const resume = pageFor("resume");
  return (
    <aside className="side" aria-label="About Mayank">
      <Avatar />
      <div className="who">
        <h1 className="name">{profile.name}</h1>
      </div>
      <StatusPill />
      <p className="bio">{copy.heroA.body}</p>
      <a className="btn btn-paper say" href={say.path}>
        {say.label}
      </a>
      <details className="more" open suppressHydrationWarning data-js-more>
        <summary>
          More about me <ChevronIcon />
        </summary>
        <ul className="facts">
          <Row icon="beaker">
            <span>{currentRole()}</span>
          </Row>
          <Row icon="location">
            <span>{profile.location}</span>
          </Row>
          <Row icon="clock">
            <span className="clock" data-js-clock>
              India time
            </span>
          </Row>
          {shownLinks(profile.socials).map((s) => (
            <Row key={s.label} icon="link">
              <a href={s.href} target="_blank" rel="noopener">
                {LINK_LABEL[s.label] ?? s.label}
              </a>
            </Row>
          ))}
          <Row icon="file">
            <a href={resume.path}>{resume.label}</a>
          </Row>
        </ul>
        <section aria-labelledby="ach-h">
          <h2 id="ach-h">Achievements</h2>
          <Badges />
          <a className="ach-all" href="/about#achievements">
            All achievements
          </a>
        </section>
        <section aria-labelledby="ch-h">
          <h2 id="ch-h">Channels</h2>
          <ChannelsLine />
        </section>
      </details>
      {/* Constant string: closes the fold under 768 px before first paint (src/lib/more-script.ts). It must stay the
          details' very next sibling: the script closes previousElementSibling. */}
      <script dangerouslySetInnerHTML={{ __html: MORE_SCRIPT }} />
      <JourneyTicket />
    </aside>
  );
}
