import { existsSync, readdirSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { guardEnv, loadTerms, GuardConfigError } from "./env.ts";
import type { DistContext, Terms } from "./types.ts";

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
    const file = join(root, ".next", src.slice("/_next/".length));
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
 * The folder holding the prerendered pages, relative to root. Local and CI builds put them in .next/server/app.
 * On Vercel, Next's deployment adapter ("Running onBuildComplete from Vercel") writes them under .next/output
 * instead, so look there too. Every page is still scanned; this only finds where they are.
 */
export function findAppDir(root: string): string | undefined {
  const std = join(".next", "server", "app");
  if (existsSync(join(root, std, "index.html"))) return std;
  for (const base of [join(".next", "output"), join(".next", "adapter")]) {
    const hit = walk(join(root, base)).find(
      (f) => f === "index.html" || f.endsWith("/index.html"),
    );
    if (hit) return join(base, hit.slice(0, -"index.html".length));
  }
  return undefined;
}

export async function loadDistContext(
  root: string,
  opts: { terms?: Terms; env?: Record<string, string | undefined> } = {},
): Promise<DistContext> {
  const procEnv = opts.env ?? process.env;
  const terms = opts.terms ?? loadTerms(procEnv);
  const appRel = findAppDir(root);
  if (!appRel)
    throw new GuardConfigError(
      `no build output found; run next build first (found .next: [${names(join(root, ".next"))}], .next/output: [${
        walk(join(root, ".next", "output"))
          .slice(0, 60)
          .join(", ") || "missing"
      }])`,
    );
  const appDir = join(root, appRel);
  const appFiles = walk(appDir).filter((f) => /\.(html|rsc|body)$/.test(f));

  const pages: DistContext["pages"] = [];
  const texts: DistContext["texts"] = [];
  for (const f of appFiles) {
    const text = await readFile(join(appDir, f), "utf8");
    texts.push({ path: join(appRel, f), text });
    if (f.endsWith(".html"))
      pages.push({
        route: f === "index.html" ? "/" : `/${f.slice(0, -5)}`,
        html: text,
      });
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
  };
}
