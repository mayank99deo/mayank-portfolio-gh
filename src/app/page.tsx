import { workCount } from "@/lib/content";
import { Banner } from "@/components/home/banner";
import { Composer } from "@/components/home/composer";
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
// Pinned, the numbers ledger, the reels, then (Task 10) the graph and Month by month, and last "Write to me".
export default function Home() {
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
            <Composer />
          </div>
        </div>
      </main>
      <SiteFooter sheet="overview" />
    </>
  );
}
