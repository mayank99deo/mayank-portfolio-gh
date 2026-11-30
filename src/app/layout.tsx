import type { Metadata, Viewport } from "next";
import { copy, profile } from "@content/site";
import { tour } from "@content/tour";
import { bootScript } from "@/lib/boot-script";
import { siteOrigin } from "@/lib/build-info";
import { PageBehaviour } from "@/components/islands/page-behaviour";
import { SiteHeader } from "@/components/shell/site-header";
import { display, hand, text } from "./fonts";
import "./globals.css";

const origin = siteOrigin(process.env);

export const metadata: Metadata = {
  ...(origin ? { metadataBase: new URL(origin) } : {}),
  title: { default: profile.name, template: `%s · ${profile.name}` },
  description: profile.bio,
};

export const viewport: Viewport = {
  themeColor: "#17120E",
  colorScheme: "dark",
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${text.variable} ${display.variable} ${hand.variable}`}
    >
      <head>
        {/* A constant string with no request input (only the quip count): sets data-* on <html> before first paint. */}
        <script
          dangerouslySetInnerHTML={{
            __html: bootScript(copy.heroB.quips.length),
          }}
        />
      </head>
      <body>
        <SiteHeader />
        {children}
        <PageBehaviour notes={tour.length} />
      </body>
    </html>
  );
}
