import type { Metadata } from "next";
import type { ComponentType } from "react";
import { notFound } from "next/navigation";
import { pages } from "@content/pages";
import { profile } from "@content/site";
import { repoPage, repoSlugs } from "@/lib/repo";
import type { RepoPage } from "@/lib/repo";
import { SectionSpy } from "@/components/islands/section-spy";
import { DiffView } from "@/components/parts/diff-view";
import { Pipeline } from "@/components/parts/pipeline";
import { AboutSide } from "@/components/repo/about-side";
import { Folders } from "@/components/repo/folders";
import { Ideas } from "@/components/repo/ideas";
import { Milestones } from "@/components/repo/milestones";
import { PrevNext } from "@/components/repo/prev-next";
import { Readme } from "@/components/repo/readme";
import { ArrowIcon, Octicon } from "@/components/shell/icons";
import { RepoHeader } from "@/components/shell/repo-header";
import { SiteFooter } from "@/components/shell/site-footer";

export const dynamic = "error";
export const dynamicParams = false;

export function generateStaticParams() {
  return repoSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/work/[slug]">): Promise<Metadata> {
  const page = repoPage((await params).slug);
  return page
    ? { title: page.project.title, description: page.project.oneLiner }
    : {};
}

/** The one filled button (paper) and the "Source" ghost button, in the repo header. */
function Actions({ page }: { page: RepoPage }) {
  const { primary, source } = page;
  if (!primary && !source) return null;
  const external = primary?.href?.startsWith("https://");
  return (
    <>
      {primary?.href ? (
        <a
          className="btn btn-paper"
          href={primary.href}
          {...(external ? { target: "_blank", rel: "noopener" } : {})}
        >
          {primary.label}
          {external ? <Octicon name="external" /> : null}
        </a>
      ) : primary ? (
        <span className="btn btn-off">
          <Octicon name="archive" />
          {primary.label}
        </span>
      ) : null}
      {source ? (
        <a className="btn" href={source} target="_blank" rel="noopener">
          <Octicon name="code" />
          Source
          <Octicon name="external" />
        </a>
      ) : null}
    </>
  );
}

// A repository page: the header with its section tabs, the banner, then the sections on the left and the About side
// on the right (above the README on phones), and the previous and next projects. Every section is server-rendered on
// the one URL; the tabs are #links, and the section-spy island only moves the current mark.
export default async function RepoRoute({ params }: PageProps<"/work/[slug]">) {
  const { slug } = await params;
  const page = repoPage(slug);
  if (!page) notFound();
  const p = page.project;
  const has = new Set(page.tabs.map((t) => t.id));
  const Doc: ComponentType | undefined = p.readme
    ? (await import(`@content/case-studies/${slug}.mdx`)).default
    : undefined;

  return (
    <>
      <main id="main" className="repo">
        <RepoHeader
          crumbs={[
            { label: profile.slug, href: "/" },
            { label: "work", href: "/work" },
            { label: p.repo.name },
          ]}
          name={p.repo.name}
          icon={page.icon}
          label={page.label}
          actions={<Actions page={page} />}
          tabs={page.tabs}
        />
        <div className="wrap repo-wrap">
          {page.banner ? (
            <p className="repo-banner">
              <Octicon name={page.banner === "archived" ? "archive" : "lock"} />
              <span>{pages.repo[page.banner]}</span>
            </p>
          ) : null}
          {p.disclaimer ? (
            <p className="repo-banner">
              <Octicon name="info" />
              <span>{p.disclaimer}</span>
            </p>
          ) : null}
          <div className="page-2col repo-body">
            <AboutSide page={page} />
            <div className="repo-main">
              <Readme project={p} Doc={Doc} />
              {has.has("tools") ? <Folders folders={page.folders} /> : null}
              {has.has("how-it-works") ? (
                <section
                  id="how-it-works"
                  className="repo-sec"
                  aria-labelledby="how-h"
                >
                  <h2 id="how-h" className="sec-h">
                    <Octicon name="workflow" />
                    How it works
                  </h2>
                  {p.actions?.map((w) => (
                    <Pipeline key={w.file} workflow={w} />
                  ))}
                </section>
              ) : null}
              {has.has("before-after") ? (
                <section
                  id="before-after"
                  className="repo-sec"
                  aria-labelledby="ba-h"
                >
                  <h2 id="ba-h" className="sec-h">
                    <Octicon name="file" />
                    Before <ArrowIcon />
                    <span className="vh">and</span> after
                  </h2>
                  {p.diffs?.map((d, i) => (
                    <DiffView
                      key={d.file}
                      diff={d}
                      id={`${p.repo.name}-${i}`}
                    />
                  ))}
                </section>
              ) : null}
              {has.has("ideas") ? <Ideas issues={p.issues ?? []} /> : null}
              {has.has("milestones") ? (
                <Milestones releases={p.releases ?? []} />
              ) : null}
            </div>
          </div>
          <PrevNext prev={page.prev} next={page.next} />
        </div>
        <SectionSpy />
      </main>
      <SiteFooter sheet={page.sheet} />
    </>
  );
}
