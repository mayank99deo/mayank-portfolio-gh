import { redactorFor } from "./scan.ts";
import { linkApproved, urlAllowed } from "../links.allow.ts";
import { allLinks, projectMedia } from "./links.ts";
import type { Located } from "./links.ts";
import type { Media } from "../../../content/schema.ts";
import type {
  DistContext,
  DistRule,
  SourceContext,
  SourceRule,
  Violation,
} from "../types.ts";

const HOST_OK = (h: string) =>
  h.endsWith(".public.blob.vercel-storage.com") || h === "i.ytimg.com";
const YT_ID = /^[\w-]{11}$/;
const IG_ID = /^[\w-]{5,40}$/;

/** Root-relative path, or an https URL on an allowlisted media host. */
export function mediaUrlOk(src: string): boolean {
  if (src.startsWith("/")) return !src.startsWith("//") && !src.includes("\\");
  try {
    const u = new URL(src);
    return u.protocol === "https:" && HOST_OK(u.hostname);
  } catch {
    return false;
  }
}

/** http(s) URLs in a text; stops at whitespace, quotes, backtick, $ { } ( ) < > and backslash, and trims . , ; : */
export function absoluteUrls(text: string): string[] {
  return [...text.matchAll(/https?:\/\/[^\s"'`${}()<>\\]+/g)]
    .map((m) => m[0].replace(/[.,;:]+$/, ""))
    .filter((u) => /^https?:\/\/./.test(u));
}

const PAGE_CODE = /^src\/.*\.(?:ts|tsx|css|mjs)$/;

const STOP = String.raw`[^\s"'\x60{}()<>\\[\]]`;
const SCHEME = /^[a-z][a-z\d+.-]*:/i;

/**
 * Every link an MDX file can render, for an exact check: absolute http(s) URLs anywhere in it (any case), mailto: and
 * tel: tokens, and the destinations of Markdown links, images and reference definitions and of href/src attributes
 * that carry a scheme or start with "//". Root-relative paths, #fragments and bare relative paths stay on the site
 * and are skipped.
 */
export function mdxLinks(source: string): string[] {
  const out = new Set<string>();
  const trim = (u: string) => u.replace(/[.,;:!?]+$/, "");
  for (const m of source.matchAll(new RegExp(String.raw`https?:\/\/${STOP}+`, "gi")))
    out.add(trim(m[0]));
  for (const m of source.matchAll(new RegExp(String.raw`\b(?:mailto|tel):${STOP}*`, "gi")))
    out.add(trim(m[0]));
  const dest = (raw: string) => {
    const v = raw.trim().replace(/^<(.*)>$/, "$1").trim();
    if (v.startsWith("//") || SCHEME.test(v)) out.add(v);
  };
  for (const m of source.matchAll(/\]\(\s*(<[^>]*>|[^\s)]+)/g)) dest(m[1]);
  for (const m of source.matchAll(/^ {0,3}\[[^\]]+\]:\s*(<[^>]*>|\S+)/gm)) dest(m[1]);
  for (const m of source.matchAll(
    /\b(?:href|src)\s*=\s*(?:"([^"]*)"|'([^']*)'|\{\s*(?:"([^"]*)"|'([^']*)'|\x60([^\x60]*)\x60)\s*\})/gi,
  ))
    dest(m[1] ?? m[2] ?? m[3] ?? m[4] ?? m[5] ?? "");
  return [...out];
}

export const g7: SourceRule = (ctx: SourceContext): Violation[] => {
  const redact = redactorFor(ctx.terms);
  const out: Violation[] = [];
  const fail = (file: string, path: string, detail: string) =>
    out.push({
      rule: "G7",
      level: "fail",
      file: redact(file),
      path: redact(path),
      detail,
    });

  for (const l of allLinks(ctx)) {
    const href: string = l.value.href;
    let proto = "";
    try {
      proto = new URL(href).protocol;
    } catch {
      /* falls through as invalid */
    }
    if (proto !== "https:" && proto !== "mailto:" && proto !== "tel:")
      fail(l.file, l.path, "link must be https, mailto or the approved tel");
    else if (!linkApproved(href))
      fail(l.file, l.path, "link is not on the approved list");
    // `confirm: true` marks a local draft. It fails in every env so the pre-commit hook keeps it out of history.
    if (l.value.confirm === true)
      fail(
        l.file,
        l.path,
        "unconfirmed link (confirm: true is never committed)",
      );
  }

  const checkEmbedId = (
    file: string,
    path: string,
    provider: string | undefined,
    id: string,
  ) => {
    if (provider === "youtube" && !YT_ID.test(id))
      fail(file, path, "invalid YouTube id");
    else if (provider === "instagram" && !IG_ID.test(id))
      fail(file, path, "invalid Instagram id");
    else if (provider !== "youtube" && provider !== "instagram")
      fail(file, path, "embed has no known provider");
  };
  const checkMedia = ({ file, path, value }: Located<Media>) => {
    if (value.kind === "embed")
      checkEmbedId(file, `${path}.src`, value.provider, value.src);
    else if (!mediaUrlOk(value.src))
      fail(file, `${path}.src`, "media host not allowed");
    if (value.poster !== undefined && !mediaUrlOk(value.poster))
      fail(file, `${path}.poster`, "poster host not allowed");
  };
  ctx.content.projects.forEach((p, i) => {
    projectMedia(p, i).forEach(checkMedia);
    (p.deployments ?? []).forEach((d, j) => {
      if (d.state === "inactive" && d.link)
        fail(
          "content/projects.ts",
          `projects[${i}].deployments[${j}].link`,
          "inactive deployment has a link",
        );
    });
  });
  const av = ctx.content.profile.avatar.src;
  if (!mediaUrlOk(av))
    fail("content/site.ts", "profile.avatar.src", "media host not allowed");
  ctx.content.reels.forEach((r, i) => {
    const f = "content/creator.ts";
    checkEmbedId(f, `reels[${i}].embedId`, r.provider, r.embedId);
    if (r.poster !== undefined && !mediaUrlOk(r.poster))
      fail(f, `reels[${i}].poster`, "poster host not allowed");
  });
  // MDX (the case studies, and any other .mdx in the repository): every link is on the approved list, exactly, the
  // same as content links. The reel embed bases that page code may hold are not accepted here.
  const mdx = new Map<string, string>();
  for (const [slug, source] of Object.entries(ctx.mdx))
    mdx.set(`content/case-studies/${slug}.mdx`, source);
  for (const t of ctx.repoTexts)
    if (/\.mdx$/i.test(t.path) && !mdx.has(t.path)) mdx.set(t.path, t.text);
  for (const [file, source] of mdx)
    for (const href of mdxLinks(source)) {
      let proto = "";
      try {
        proto = new URL(href).protocol;
      } catch {
        /* protocol-relative or invalid: falls through */
      }
      if (proto !== "https:" && proto !== "mailto:" && proto !== "tel:")
        fail(file, href, "MDX link must be https, mailto or the approved tel");
      else if (!linkApproved(href))
        fail(file, href, "MDX link is not on the approved list");
    }

  // Page code: every URL in src/ is approved, infrastructure, this repository or one of its commits.
  for (const t of ctx.repoTexts) {
    if (!PAGE_CODE.test(t.path)) continue;
    for (const url of absoluteUrls(t.text))
      if (!urlAllowed(url))
        fail(redact(t.path), url, "URL in page code is not approved");
  }
  return out;
};

/** Absolute URLs in href, src, srcset, action and poster attributes; relative URLs are skipped. */
function attributeUrls(html: string): string[] {
  const out: string[] = [];
  for (const m of html.matchAll(
    /\b(href|src|srcset|action|poster)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi,
  )) {
    const value = m[2] ?? m[3] ?? "";
    const parts =
      m[1].toLowerCase() === "srcset"
        ? value.split(",").map((c) => c.trim().split(/\s+/)[0])
        : [value.trim()];
    for (const u of parts) if (/^(?:https?:)?\/\//i.test(u)) out.push(u);
  }
  return out;
}

/** A link to github.com/<handle> or anything under it, in any case, with or without www. */
function githubOf(handle: string): RegExp {
  const h = handle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  // a JSON-escaped slash (github.com\/name) counts too
  return new RegExp(
    String.raw`(?:^|[^\w.-])(?:www\.)?github\.com\\?/${h}(?![\w-])`,
    "i",
  );
}

/**
 * Built output: no plain-http links, and embeds load on click so no iframe is prerendered. While his GitHub links are
 * hidden (profile.showGithub off), no page, payload, script or stylesheet may carry a link to his profile or its repos.
 */
export const g7Dist: DistRule = (ctx: DistContext): Violation[] => {
  const redact = redactorFor(ctx.terms);
  const out: Violation[] = [];
  if (ctx.hiddenGithub) {
    const re = githubOf(ctx.hiddenGithub);
    const files = [
      ...ctx.pages.map((p) => ({ file: `page ${p.route}`, text: p.html })),
      ...ctx.texts.map((t) => ({ file: t.path, text: t.text })),
    ];
    const seen = new Set<string>();
    for (const { file, text } of files)
      if (!seen.has(file) && re.test(text)) {
        seen.add(file);
        out.push({
          rule: "G7",
          level: "fail",
          file: redact(file),
          path: "github",
          detail: "link to his hidden GitHub profile (profile.showGithub is off)",
        });
      }
  }
  for (const p of ctx.pages) {
    const file = redact(`page ${p.route}`);
    if (/href\s*=\s*["']http:/i.test(p.html))
      out.push({
        rule: "G7",
        level: "fail",
        file,
        path: "html",
        detail: "plain http link",
      });
    if (/<iframe[\s>]/i.test(p.html))
      out.push({
        rule: "G7",
        level: "fail",
        file,
        path: "html",
        detail: "prerendered iframe",
      });
    for (const url of attributeUrls(p.html))
      if (!urlAllowed(url))
        out.push({
          rule: "G7",
          level: "fail",
          file,
          path: redact(url),
          detail: "absolute URL in built page is not approved",
        });
  }
  return out;
};
