import type { Metadata } from "next";
import { pages } from "@content/pages";
import { now } from "@content/now";
import { boardColumns } from "@/lib/board";
import { workCount } from "@/lib/content";
import { whenLabel } from "@/lib/dates";
import { sheetFor } from "@/lib/sheets";
import { Board } from "@/components/now/board";
import { InkFilter } from "@/components/shell/ink-filter";
import { PageHead } from "@/components/shell/page-head";
import { SiteFooter } from "@/components/shell/site-footer";
import { Tabs } from "@/components/shell/tabs";

export const dynamic = "error";
export const metadata: Metadata = { title: sheetFor("now").title };

export default function NowPage() {
  return (
    <>
      <main id="main">
        <InkFilter />
        <Tabs current="now" workCount={workCount()} />
        <div className="wrap now">
          <PageHead title="Now" lead={pages.now.lead}>
            <p className="now-updated">Updated {whenLabel(now.updated)}</p>
          </PageHead>
          <Board columns={boardColumns()} />
        </div>
      </main>
      <SiteFooter sheet="now" />
    </>
  );
}
