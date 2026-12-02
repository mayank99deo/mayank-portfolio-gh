import type { Metadata } from "next";
import { profile } from "@content/site";
import { fileSize, resumeModel, resumeText } from "@/lib/resume";
import { sheetFor } from "@/lib/sheets";
import { ResumeDoc } from "@/components/resume/resume-doc";
import { ResumeTools } from "@/components/islands/resume-tools";
import { Octicon } from "@/components/shell/icons";
import { PageHead } from "@/components/shell/page-head";
import { SiteFooter } from "@/components/shell/site-footer";

export const dynamic = "error";

export const metadata: Metadata = { title: sheetFor("resume").title };

// GitHub's file view of resume.md. Preview and Plain text are two radios that CSS switches with :has(), so both work
// without JS; Print and Copy need JS and stay hidden until the head script says it is on. Print keeps only the
// Preview sheet, on one A4 page. Download PDF is that same print, hosted; it is a plain link, so it works without JS.
export default function ResumePage() {
  const m = resumeModel();
  const pdf = profile.resumePdf;
  return (
    <>
      <main id="main" className="rs">
        <div className="wrap rs-wrap">
          <PageHead
            title={sheetFor("resume").title}
            crumbs={[
              { label: profile.slug, href: "/" },
              { label: "resume" },
              { label: "resume.md" },
            ]}
          />
          <div className="rs-file">
            <div className="rs-bar">
              <fieldset className="rs-seg">
                <legend className="vh">Show resume.md as</legend>
                <input
                  className="vh"
                  type="radio"
                  id="rs-preview"
                  name="rs-view"
                  value="preview"
                  defaultChecked
                />
                <label htmlFor="rs-preview">
                  <Octicon name="eye" />
                  Preview
                </label>
                <input
                  className="vh"
                  type="radio"
                  id="rs-plain"
                  name="rs-view"
                  value="plain"
                />
                <label htmlFor="rs-plain">
                  <Octicon name="code" />
                  Plain text
                </label>
              </fieldset>
              <div className="rs-tools">
                <ResumeTools />
                <button type="button" className="btn" data-js-copy>
                  <Octicon name="copy" />
                  Copy
                </button>
                <button type="button" className="btn" data-js-print>
                  Print
                </button>
                {pdf ? (
                  <a className="btn" href={pdf.href} download={pdf.filename}>
                    Download PDF ({fileSize(pdf.bytes)})
                  </a>
                ) : null}
              </div>
            </div>
            <div className="rs-preview">
              <ResumeDoc m={m} />
            </div>
            <div className="rs-plain">
              <pre id="resume-raw">{resumeText(m)}</pre>
            </div>
          </div>
        </div>
      </main>
      <SiteFooter sheet="resume" />
    </>
  );
}
