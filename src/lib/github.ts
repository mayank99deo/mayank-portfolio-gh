// The GitHub switch (profile.showGithub). While it is off, links to his GitHub profile and to any repo under it are
// left out wherever the site renders links: the sidebar, the resume header, the cards' and repo pages' Source buttons,
// a repo page's About links and its folders. Other GitHub accounts (the U-Cut org, this site's own repo) are not his
// profile and stay. Server only: it reads content, so islands never import it (src/lib/islands.test.ts).
import { profile } from "../../content/site.ts";

/** True for github.com/<handle> itself or anything under it, in any letter case, with or without www. */
export function isGithubOf(href: string, handle: string): boolean {
  const m = /^https?:\/\/(?:www\.)?github\.com\/([^/?#]+)/i.exec(href);
  return !!m && m[1].toLowerCase() === handle.toLowerCase();
}

/** The links that may render now: all of them, or all but his GitHub ones while the switch is off. */
export function shownLinks<T extends { href: string }>(
  links: readonly T[],
  show: boolean = profile.showGithub,
  handle: string = profile.githubPrimary,
): T[] {
  return show ? [...links] : links.filter((l) => !isGithubOf(l.href, handle));
}
