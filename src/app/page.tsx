import { Suspense } from "react";
import { graphYears } from "@/lib/career";
import { workCount } from "@/lib/content";
import { istToday } from "@/lib/graph";
import { Banner } from "@/components/home/banner";
import { CareerGraph } from "@/components/home/career-graph";
import { Composer } from "@/components/home/composer";
import { Feed } from "@/components/home/feed";
import { Numbers } from "@/components/home/numbers";
import { Pinned } from "@/components/home/pinned";
import { ReadmeSheet } from "@/components/home/readme-sheet";
import { Reels } from "@/components/home/reels";
import { ProfileSidebar } from "@/components/profile/profile-sidebar";
import { InkFilter } from "@/components/shell/ink-filter";
import { SiteFooter } from "@/components/shell/site-footer";
import { Tabs } from "@/components/shell/tabs";

export const dynamic = "error";

// The first-visit banner, the tabs and the two columns: the profile on the left; on the right the README sheet,
// Pinned, the numbers ledger, the reels, the career graph, Month by month (with the up line), and last "Write to me".
// The graph, the feed and the composer each sit in their own Suspense boundary, so hydration can yield between them.
export default function Home() {
  // "Today" is the build's calendar day in India (the page is prerendered). graphYears stays number[] (Task 3); the
  // year buttons end with "Earlier", the school years before the graph's first year, so it is appended here.
  const today = istToday(new Date());
  const years = [...graphYears(today), "earlier" as const];
  return (
    <>
      <main id="main">
        <InkFilter />
        <Banner />
        <Tabs current="overview" workCount={workCount()} />
        <div className="wrap layout">
          <ProfileSidebar />
          <div className="main">
            <ReadmeSheet />
            <Pinned />
            <Numbers />
            <Reels />
            <Suspense>
              <CareerGraph today={today} years={years} />
            </Suspense>
            <Suspense>
              <Feed today={today} years={years} />
            </Suspense>
            <Suspense>
              <Composer />
            </Suspense>
          </div>
        </div>
      </main>
      <SiteFooter sheet="overview" />
    </>
  );
}
