import type { Metadata } from "next";
import { pages } from "@content/pages";
import { workCount } from "@/lib/content";
import { aboutPage } from "@/lib/about";
import { sheetFor } from "@/lib/sheets";
import { AboutSide } from "@/components/about/about-side";
import { Achievements } from "@/components/about/achievements";
import { Beyond } from "@/components/about/beyond";
import { Spine } from "@/components/about/spine";
import { CertViewer } from "@/components/islands/cert-viewer";
import { SectionSpy } from "@/components/islands/section-spy";
import { SiteFooter } from "@/components/shell/site-footer";
import { PageHead } from "@/components/shell/page-head";
import { Tabs } from "@/components/shell/tabs";

export const dynamic = "error";
export const metadata: Metadata = { title: sheetFor("about").title };

export default function About() {
  const a = aboutPage();
  return (
    <>
      <main id="main">
        <Tabs current="about" workCount={workCount()} />
        <div className="wrap">
          <PageHead title={pages.about.title} lead={pages.about.lead} />
          <div className="page-2col">
            <div className="about-main">
              <div className="upline-v">
                <Spine chapters={a.chapters} />
              </div>
              <Achievements items={a.achievements} wallLead={pages.about.wallLead} />
              <Beyond title="Beyond work" items={a.beyond} />
            </div>
            <AboutSide chapters={a.chapters} education={a.education} skills={a.skills} />
          </div>
        </div>
        <SectionSpy />
        <CertViewer />
      </main>
      <SiteFooter sheet="about" />
    </>
  );
}
