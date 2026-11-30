import { workCount } from "@/lib/content";
import { ProfileSidebar } from "@/components/profile/profile-sidebar";
import { SiteFooter } from "@/components/shell/site-footer";
import { Tabs } from "@/components/shell/tabs";

export const dynamic = "error";

// The tabs and the two columns: the profile on the left (Task 6); the sections (Tasks 7–10) fill the right.
export default function Home() {
  return (
    <>
      <main id="main">
        <Tabs current="overview" workCount={workCount()} />
        <div className="wrap layout">
          <ProfileSidebar />
          <div className="main" />
        </div>
      </main>
      <SiteFooter sheet="overview" />
    </>
  );
}
