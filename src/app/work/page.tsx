import type { Metadata } from "next";
import { pages } from "@content/pages";
import { workCount } from "@/lib/content";
import { sheetFor } from "@/lib/sheets";
import { TRACK_LABEL } from "@/lib/track-order";
import { workList } from "@/lib/work";
import { FILTER_TRACKS, TYPES } from "@/lib/work-filter";
import { WorkFilter } from "@/components/islands/work-filter";
import { InkFilter } from "@/components/shell/ink-filter";
import { PageHead } from "@/components/shell/page-head";
import { SiteFooter } from "@/components/shell/site-footer";
import { Tabs } from "@/components/shell/tabs";
import { ArchiveRows, WorkGrid } from "@/components/work/work-list";

export const dynamic = "error";
export const metadata: Metadata = { title: sheetFor("work").title };

export default function WorkPage() {
  const { grid, archive } = workList();
  return (
    <>
      <main id="main">
        <InkFilter />
        <Tabs current="work" workCount={workCount()} />
        <div className="wrap work">
          <PageHead title="Work" lead={pages.work.lead} />
          <WorkFilter
            types={TYPES.map((t) => ({ key: t.key, label: t.label }))}
            tracks={FILTER_TRACKS.map((t) => ({
              key: t,
              label: TRACK_LABEL[t],
            }))}
            total={grid.length + archive.length}
          />
          <WorkGrid cards={grid} />
          <ArchiveRows
            cards={archive}
            title="Archive"
            lead="Smaller builds and college work"
          />
        </div>
      </main>
      <SiteFooter sheet="work" />
    </>
  );
}
