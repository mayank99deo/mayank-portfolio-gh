// The site's pages, once: the tabs, the footer nav, the title block's sheet numbers, the 404's "did you mean" and
// the command palette all read this table. Order is the nav order, which is also the sheet order.

export const PAGES = [
  { key: "overview", path: "/", title: "Overview", label: "Overview" },
  { key: "work", path: "/work", title: "Work", label: "Work" },
  { key: "creator", path: "/creator", title: "Creator", label: "Creator" },
  { key: "now", path: "/now", title: "Now", label: "Now" },
  { key: "about", path: "/about", title: "About", label: "About" },
  { key: "resume", path: "/resume", title: "Resume", label: "Resume" },
  { key: "contact", path: "/contact", title: "Contact", label: "Say hi" },
] as const;

export type PageKey = (typeof PAGES)[number]["key"];
export type Page = (typeof PAGES)[number];

/** The profile tabs, GitHub's UnderlineNav. */
export const TABS = [
  "overview",
  "work",
  "creator",
  "now",
  "about",
] as const satisfies readonly PageKey[];

/** The footer row's links. */
export const FOOTER_NAV = [
  "work",
  "creator",
  "about",
  "now",
  "resume",
  "contact",
] as const satisfies readonly PageKey[];

export function pageFor(key: PageKey): Page {
  return PAGES.find((p) => p.key === key)!;
}

export function pagePaths(): string[] {
  return PAGES.map((p) => p.path);
}

// A same-site link: a path, then optionally one #fragment. No query, no trailing slash, no protocol or host.
const INTERNAL = /^(\/[^#?\s]*)(?:#[\w-]+)?$/;
const WORK_SLUG = /^\/work\/([^/]+)$/;

/**
 * True when `href` goes to a page this site builds: a PAGES path, or `/work/<slug>` for one of `slugs` (top-level
 * project slugs), each optionally followed by `#fragment`. Absolute URLs, sub-paths, unknown slugs and lookalikes such
 * as `/works` are false.
 */
export function knownPath(href: string, slugs: readonly string[]): boolean {
  const m = INTERNAL.exec(href);
  if (!m) return false;
  const path = m[1];
  if (PAGES.some((p) => p.path === path)) return true;
  const w = WORK_SLUG.exec(path);
  return w !== null && slugs.includes(w[1]);
}
