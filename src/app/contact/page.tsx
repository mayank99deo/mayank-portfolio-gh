import type { Metadata } from "next";
import { pages } from "@content/pages";
import { profile } from "@content/site";
import { contactConfigured } from "@/lib/contact";
import { sheetFor } from "@/lib/sheets";
import { ContactSide } from "@/components/contact/contact-side";
import { ContactForm } from "@/components/islands/contact-form";
import { PageHead } from "@/components/shell/page-head";
import { SiteFooter } from "@/components/shell/site-footer";

export const dynamic = "error";

export const metadata: Metadata = { title: sheetFor("contact").title };

// GitHub's "New issue": the form on the left, the sidebar on the right (under it on phones). Whether the form can
// store messages is decided at build: without the database's env vars the button reads "Continue in email" and the
// action answers with the email card.
export default function ContactPage() {
  const { title, lead, labels, sent, fallback } = pages.contact;
  const mode = contactConfigured(process.env) ? "send" : "email";
  return (
    <>
      <main id="main">
        <div className="wrap ct">
          <PageHead
            title={title}
            lead={lead}
            crumbs={[{ label: profile.slug, href: "/" }, { label: "contact" }]}
          />
          <div className="page-2col ct-grid">
            <ContactForm
              labels={labels.map(({ id, name, description }) => ({
                id,
                name,
                description,
              }))}
              mode={mode}
              email={profile.email}
              copy={{ sent, fallback }}
              face={profile.avatar.face}
            />
            <ContactSide />
          </div>
        </div>
      </main>
      <SiteFooter sheet="contact" />
    </>
  );
}
