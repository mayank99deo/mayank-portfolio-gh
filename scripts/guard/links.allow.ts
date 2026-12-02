// Approved public links. Every https link in content must be one of these; a trailing slash is ignored.
// Add a link here only after Mayank approves it.
export const approvedLinks: string[] = [
  "https://www.linkedin.com/in/mayank-narayan/",
  "https://github.com/mayank29deo",
  "https://github.com/mayank29deo/KisanSaathi",
  "https://elecbim.vercel.app",
  "https://d-human.fit",
  "https://biryaniincage.com",
  "https://github.com/U-Cut/u-cut",
  // The resume PDF, re-printed 2026-12-02 without the GitHub link; the earlier file is no longer linked.
  "https://dmfke8mn8dn84oul.public.blob.vercel-storage.com/media/Mayank-Narayan-Resume-2026-12.pdf?download=1",
  // The Meet Mayank reel on Home (Mayank, 2026-12-02): this one file on his Blob store, not the host.
  "https://dmfke8mn8dn84oul.public.blob.vercel-storage.com/media/meet-mayank.mp4",
];

export const approvedMailto: string[] = ["mailto:mayank29deo@gmail.com"];

// Mayank's own number, published with his consent (2026-11-30). Any other tel: link fails.
export const approvedTel: string[] = ["tel:+917004369269"];

const trimSlash = (href: string) => href.replace(/\/+$/, "");
const APPROVED = new Set([
  ...approvedLinks.map(trimSlash),
  ...approvedMailto,
  ...approvedTel,
]);

/** True for an approved https link (trailing slashes ignored), the approved mailto or the approved tel link. */
export function linkApproved(href: string): boolean {
  return href.startsWith("mailto:") || href.startsWith("tel:")
    ? APPROVED.has(href)
    : APPROVED.has(trimSlash(href));
}

/** This site's own repository; commit links on the title block point here. */
export const SITE_REPO = "https://github.com/mayank99deo/mayank-portfolio-gh";

/** Namespace and vocabulary URLs that appear in markup and carry no link. */
export const infraUrls: string[] = [
  "http://www.w3.org/2000/svg",
  "http://www.w3.org/1999/xlink",
  "https://schema.org",
];

const INFRA = new Set(infraUrls.map(trimSlash));
const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const COMMIT = new RegExp(
  `^${escapeRegExp(SITE_REPO)}/commit(/[0-9a-f]{7,40})?$`,
);

/**
 * Reel embed and watch bases, up to the id (the creator page's player and its "watch on" link). Accepted in page code
 * and built pages only, as the bare base (what a template literal yields before its id) or the base plus an id of the
 * provider's shape; content and MDX links stay exact-match against the approved list.
 */
export const EMBED_BASES: string[] = [
  "https://www.youtube-nocookie.com/embed/",
  "https://www.youtube.com/watch?v=",
  "https://www.instagram.com/reel/",
];
const EMBED_REST: RegExp[] = [
  /^(?:[\w-]{11}(?:\?[\w=&-]*)?)?$/, // a YouTube id, then the player's own query
  /^(?:[\w-]{11})?$/, // a YouTube id
  /^(?:[\w-]{5,40}\/(?:embed\/)?)?$/, // an Instagram reel id, then its embed page
];

/** Approved link, infrastructure URL, this site's repository or one of its commits (trailing slashes ignored), or a reel embed base with nothing past an id. */
export function urlAllowed(url: string): boolean {
  const u = trimSlash(url);
  return (
    linkApproved(url) ||
    INFRA.has(u) ||
    u === SITE_REPO ||
    COMMIT.test(u) ||
    EMBED_BASES.some(
      (b, i) => url.startsWith(b) && EMBED_REST[i].test(url.slice(b.length)),
    )
  );
}
