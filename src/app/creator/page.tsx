import type { Metadata } from "next";
import { workCount } from "@/lib/content";
import { stateLabel } from "@/lib/cards";
import { sheetFor } from "@/lib/sheets";
import { studioPage } from "@/lib/studio";
import { Channels } from "@/components/creator/channels";
import { Film } from "@/components/creator/film";
import { Wall } from "@/components/creator/wall";
import { SectionSpy } from "@/components/islands/section-spy";
import { Pipeline } from "@/components/parts/pipeline";
import { InkFilter } from "@/components/shell/ink-filter";
import { RepoHeader } from "@/components/shell/repo-header";
import { SiteFooter } from "@/components/shell/site-footer";
import { Tabs } from "@/components/shell/tabs";

export const dynamic = "error";

export const metadata: Metadata = {
  title: sheetFor("creator").title,
  description: "Reels, channels and how I make them.",
};

// The studio repository: tabs, its header, a paper-cut strip, then the wall, the channel folders, the pipeline and the
// film. The paper-cuts and kraft tape live on this page only.
export default function Creator() {
  const { project, channels, workflow } = studioPage();
  return (
    <>
      <main id="main">
        <InkFilter />
        <Tabs current="creator" workCount={workCount()} />
        <RepoHeader
          crumbs={[{ label: "Overview", href: "/" }, { label: "Creator" }]}
          name="mayank / studio"
          icon="play"
          label={stateLabel(project)}
          line={project.summary}
          tabs={[
            { id: "reels", label: "Reels", icon: "play" },
            {
              id: "channels",
              label: "Channels",
              icon: "folder",
              count: channels.length,
            },
            { id: "how-i-make-reels", label: "How I make reels", icon: "workflow" },
            { id: "film", label: "Film", icon: "tag" },
          ]}
        />
        <div className="wrap creator">
          <div className="cuts" aria-hidden="true">
            <i />
            <i />
            <i />
          </div>
          <Wall />
          <Channels />
          <section
            id="how-i-make-reels"
            className="cr-sec"
            aria-labelledby="how-h"
          >
            <h2 id="how-h" className="sec-h">
              How I make reels
            </h2>
            <Pipeline workflow={workflow} />
          </section>
          <Film />
        </div>
        <SectionSpy />
      </main>
      <SiteFooter sheet="creator" />
    </>
  );
}
