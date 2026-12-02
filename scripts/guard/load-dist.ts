import { existsSync, readdirSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { gzipSync } from "node:zlib";
import { guardEnv, loadTerms, GuardConfigError } from "./env.ts";
import type { DistContext, Terms } from "./types.ts";
import type * as M_site from "../../content/site.ts";

function walk(dir: string, rel = ""): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.name === "node_modules") continue;
    const r = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) out.push(...walk(join(dir, e.name), r));
    else if (e.isFile()) out.push(r);
  }
  return out.sort();
}

/** Same-origin static script srcs in a page that modern browsers load (nomodule skipped), deduplicated, query/hash dropped. */
export function scriptSrcs(html: string): string[] {
  const out: string[] = [];
  for (const m of html.matchAll(/<script\b([^>]*)>/gi)) {
    const attrs = m[1];
    if (/(^|\s)nomodule(\s|=|\/|$)/i.test(attrs)) continue;
    const src = /\bsrc\s*=\s*["'](\/_next\/static\/[^"'?#]+)/i.exec(attrs);
    if (src && !out.includes(src[1])) out.push(src[1]);
  }
  return out;
}

/** Sum of gzip bytes of every script the home page loads. */
export async function homeScriptsGz(
  root: string,
  html: string,
): Promise<number> {
  let total = 0;
  for (const src of scriptSrcs(html)) {
    // Local/CI builds keep the file in .next/static; Vercel's adapter output also has it under .next/output/static.
    const local = join(root, ".next", src.slice("/_next/".length));
    const file = existsSync(local)
      ? local
      : join(root, ".next", "output", "static", src.slice(1));
    let bytes: Buffer;
    try {
      bytes = await readFile(file);
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === "ENOENT")
        throw new GuardConfigError(
          `home page references ${src} but the file is missing from .next; rebuild`,
        );
      throw err;
    }
    total += gzipSync(bytes).length;
  }
  return total;
}

/** Folder and file names only, never contents, so a failing build log shows where the output went. */
function names(dir: string): string {
  return existsSync(dir) ? readdirSync(dir).slice(0, 40).join(", ") : "missing";
}

/**
 * The prerendered files to scan, each with its page route (undefined for RSC payloads and bodies). Local and CI builds
 * put them in .next/server/app. On Vercel, Next 16's deployment adapter ("Running onBuildComplete from Vercel") writes
 * Build Output API files under .next/output instead: pages as functions/<name>.prerender-fallback.html, payloads as
 * *.prerender-fallback.rsc, and 404/500 as static/*.html. Either way every page is scanned; undefined means neither.
 */
export function prerenderedFiles(
  root: string,
): { rel: string; route?: string }[] | undefined {
  const std = join(".next", "server", "app");
  const stdFiles = walk(join(root, std)).filter((f) =>
    /\.(html|rsc|body)$/.test(f),
  );
  if (stdFiles.includes("index.html"))
    return stdFiles.map((f) => ({
      rel: join(std, f),
      route: f.endsWith(".html")
        ? f === "index.html"
          ? "/"
          : `/${f.slice(0, -5)}`
        : undefined,
    }));
  const fn = join(".next", "output", "functions");
  const fnFiles = walk(join(root, fn));
  if (!fnFiles.includes("index.prerender-fallback.html")) return undefined;
  const out: { rel: string; route?: string }[] = fnFiles
    .filter((f) => /\.prerender-fallback\.(html|rsc)$/.test(f))
    .map((f) => {
      const page = /^(.*)\.prerender-fallback\.html$/.exec(f)?.[1];
      return {
        rel: join(fn, f),
        route:
          page === undefined ? undefined : page === "index" ? "/" : `/${page}`,
      };
    });
  const st = join(".next", "output", "static");
  for (const f of walk(join(root, st)).filter((f) => f.endsWith(".html")))
    out.push({
      rel: join(st, f),
      route: f === "404.html" ? "/_not-found" : `/${f.slice(0, -5)}`,
    });
  return out;
}

export async function loadDistContext(
  root: string,
  opts: { terms?: Terms; env?: Record<string, string | undefined> } = {},
): Promise<DistContext> {
  const procEnv = opts.env ?? process.env;
  const terms = opts.terms ?? loadTerms(procEnv);
  const files = prerenderedFiles(root);
  if (!files)
    throw new GuardConfigError(
      `no build output found; run next build first (found .next: [${names(join(root, ".next"))}], .next/output: [${
        walk(join(root, ".next", "output"))
          .slice(0, 60)
          .join(", ") || "missing"
      }])`,
    );

  const pages: DistContext["pages"] = [];
  const texts: DistContext["texts"] = [];
  for (const { rel, route } of files) {
    const text = await readFile(join(root, rel), "utf8");
    texts.push({ path: rel, text });
    if (route) pages.push({ route, html: text });
  }
  for (const f of walk(join(root, ".next", "static", "chunks")).filter((f) =>
    f.endsWith(".js"),
  )) {
    texts.push({
      path: `.next/static/chunks/${f}`,
      text: await readFile(join(root, ".next", "static", "chunks", f), "utf8"),
    });
  }
  const staticDir = join(root, ".next", "static");
  for (const f of walk(staticDir).filter((f) => f.endsWith(".css"))) {
    texts.push({
      path: `.next/static/${f}`,
      text: await readFile(join(staticDir, f), "utf8"),
    });
  }
  const home = pages.find((p) => p.route === "/")!;
  const budget = JSON.parse(
    await readFile(join(root, "scripts", "guard", "budget.json"), "utf8"),
  ) as DistContext["budget"];
  return {
    pages,
    texts,
    homeScriptsGzBytes: await homeScriptsGz(root, home.html),
    budget,
    terms,
    env: guardEnv(procEnv),
    hiddenGithub: await hiddenGithub(root),
  };
}

/** His GitHub handle while the content switch hides it, else undefined (also for a root without content). */
async function hiddenGithub(root: string): Promise<string | undefined> {
  const site = join(root, "content", "site.ts");
  if (!existsSync(site)) return undefined;
  const { profile } = (await import(pathToFileURL(site).href)) as typeof M_site;
  return profile.showGithub ? undefined : profile.githubPrimary;
}
