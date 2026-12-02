import { graphYears } from "@/lib/career";
import { workCount } from "@/lib/content";
import { istToday } from "@/lib/graph";
import { Banner } from "@/components/home/banner";
import { CareerGraph } from "@/components/home/career-graph";
import { Composer } from "@/components/home/composer";
import { Feed } from "@/components/home/feed";
import { MeetReel } from "@/components/home/meet-reel";
import { Numbers } from "@/components/home/numbers";
import { Pinned } from "@/components/home/pinned";
import { ReadmeSheet } from "@/components/home/readme-sheet";
import { Reels } from "@/components/home/reels";
import { ProfileSidebar } from "@/components/profile/profile-sidebar";
import { InkFilter } from "@/components/shell/ink-filter";
import { SiteFooter } from "@/components/shell/site-footer";
import { Tabs } from "@/components/shell/tabs";

export const dynamic = "error";

// The first-visit banner, the tabs and the two columns: the profile on the left; on the right the README sheet, the
// Meet Mayank reel, Pinned, the numbers ledger, the reels, the career graph, Month by month (with the up line), and
// last "Write to me".
// No Suspense boundaries here: React outlines large ones into a hidden div that only a script reveals, which would
// hide the graph, the feed and the composer from visitors without JS.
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
            <MeetReel />
            <Pinned />
            <Numbers />
            <Reels />
            <CareerGraph today={today} years={years} />
            <Feed today={today} years={years} />
            <Composer />
          </div>
        </div>
      </main>
      <SiteFooter sheet="overview" />
    </>
  );
}
