// Approved public links. Every https link in content must be one of these; a trailing slash is ignored.
// Add a link here only after Mayank approves it.
export const approvedLinks: string[] = [
  "https://www.linkedin.com/in/mayank-narayan/",
  "https://github.com/mayank29deo",
  "https://github.com/mayank29deo/KisanSaathi",
  "https://elecbim.vercel.app",
  "https://d-human.fit",
  "https://biryaniincage.com",
  "https://trumpyard.com",
  "https://github.com/U-Cut/u-cut",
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
