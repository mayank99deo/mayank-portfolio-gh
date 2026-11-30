import { workCount } from "@/lib/content";
import { Banner } from "@/components/home/banner";
import { Pinned } from "@/components/home/pinned";
import { ReadmeSheet } from "@/components/home/readme-sheet";
import { ProfileSidebar } from "@/components/profile/profile-sidebar";
import { SiteFooter } from "@/components/shell/site-footer";
import { Tabs } from "@/components/shell/tabs";

export const dynamic = "error";

// The first-visit banner, the tabs and the two columns: the profile on the left; on the right the README sheet, then
// Pinned, then the sections Tasks 9–10 add.
export default function Home() {
  return (
    <>
      <main id="main">
        <Banner />
        <Tabs current="overview" workCount={workCount()} />
        <div className="wrap layout">
          <ProfileSidebar />
          <div className="main">
            <ReadmeSheet />
            <Pinned />
          </div>
        </div>
      </main>
      <SiteFooter sheet="overview" />
    </>
  );
}
