import { profile } from "@content/site";
import { workCount } from "@/lib/content";
import { SiteFooter } from "@/components/shell/site-footer";
import { Tabs } from "@/components/shell/tabs";

export const dynamic = "error";

// Skeleton: the tabs and the two columns. The sidebar (Task 6) and the sections (Tasks 7–10) fill it in.
export default function Home() {
  return (
    <>
      <main id="main">
        <Tabs current="overview" workCount={workCount()} />
        <div className="wrap layout">
          <aside className="side" aria-label="About Mayank">
            <h1 className="name">{profile.name}</h1>
          </aside>
          <div className="main" />
        </div>
      </main>
      <SiteFooter sheet="overview" />
    </>
  );
}
