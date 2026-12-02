import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { readdir, readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { guardEnv, loadTerms } from "./env.ts";
import type * as M_site from "../../content/site.ts";
import type * as M_experience from "../../content/experience.ts";
import type * as M_achievements from "../../content/achievements.ts";
import type * as M_creator from "../../content/creator.ts";
import type * as M_now from "../../content/now.ts";
import type * as M_timeline from "../../content/timeline.ts";
import type * as M_tour from "../../content/tour.ts";
import type * as M_facts from "../../content/facts.ts";
import type * as M_projects from "../../content/projects.ts";
import type * as M_pages from "../../content/pages.ts";
import type * as M_skills from "../../content/skills.ts";
import type { ContentBundle, SourceContext, Terms } from "./types.ts";

async function load<T>(root: string, file: string): Promise<T> {
  return (await import(pathToFileURL(join(root, file)).href)) as T;
}

async function readMdx(root: string): Promise<Record<string, string>> {
  const dir = join(root, "content", "case-studies");
  if (!existsSync(dir)) return {};
  const out: Record<string, string> = {};
  for (const name of (await readdir(dir)).sort()) {
    if (name.endsWith(".mdx"))
      out[name.slice(0, -4)] = await readFile(join(dir, name), "utf8");
  }
  return out;
}

async function listPublic(
  root: string,
): Promise<{ path: string; bytes: number }[]> {
  const base = join(root, "public");
  if (!existsSync(base)) return [];
  const out: { path: string; bytes: number }[] = [];
  const walk = async (dir: string, rel: string): Promise<void> => {
    for (const e of await readdir(dir, { withFileTypes: true })) {
      const abs = join(dir, e.name);
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) await walk(abs, r);
      else if (e.isFile())
        out.push({ path: `public/${r}`, bytes: (await stat(abs)).size });
    }
  };
  await walk(base, "");
  return out.sort((a, b) => a.path.localeCompare(b.path));
}

// Dependency folders are skipped at any depth; build output, stores and tool caches only at the root, so a source
// folder such as src/app/coverage is still scanned.
const SKIP_ANYWHERE = new Set(["node_modules"]);
const SKIP_AT_ROOT = new Set([
  ".next",
  ".git",
  ".pnpm-store",
  ".vercel",
  ".turbo",
  "coverage",
]);

function walkFiles(root: string, rel = ""): string[] {
  const out: string[] = [];
  for (const e of readdirSync(join(root, rel), { withFileTypes: true })) {
    if (SKIP_ANYWHERE.has(e.name) || (!rel && SKIP_AT_ROOT.has(e.name)))
      continue;
    const r = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) out.push(...walkFiles(root, r));
    else if (e.isFile()) out.push(r);
  }
  return out.sort();
}

// Hooks export these; they would point git at the real repository instead of `root`.
const GIT_LOCATION_VARS = [
  "GIT_DIR",
  "GIT_WORK_TREE",
  "GIT_INDEX_FILE",
  "GIT_PREFIX",
  "GIT_COMMON_DIR",
];

/**
 * Tracked and untracked-not-ignored files (mode "git"), or a filesystem walk (mode "walk") when asked for, or when
 * git or .git is unavailable. An exported index (the pre-commit hook) is always walked.
 */
export function listRepoFilesWithMode(
  root: string,
  opts: { walk?: boolean } = {},
): { files: string[]; mode: "git" | "walk" } {
  if (opts.walk) return { files: walkFiles(root), mode: "walk" };
  try {
    const env = { ...process.env };
    for (const k of GIT_LOCATION_VARS) delete env[k];
    const out = execFileSync(
      "git",
      ["ls-files", "--cached", "--others", "--exclude-standard"],
      {
        cwd: root,
        env,
        encoding: "utf8",
        maxBuffer: 64 * 1024 * 1024,
        stdio: ["ignore", "pipe", "ignore"],
      },
    );
    return { files: out.split("\n").filter(Boolean), mode: "git" };
  } catch {
    return { files: walkFiles(root), mode: "walk" };
  }
}

/** Tracked and untracked-not-ignored files; a filesystem walk when git or .git is unavailable. */
export function listRepoFiles(root: string): string[] {
  return listRepoFilesWithMode(root).files;
}

const IMAGE = /\.(png|jpe?g|gif|webp|avif|svg|ico|bmp|tiff?|heic)$/i;

/** Sizes and bytes of the image files in a file list; missing files are skipped. */
export function readRepoImages(
  root: string,
  files: string[],
): { path: string; bytes: number; data: Uint8Array }[] {
  const out: { path: string; bytes: number; data: Uint8Array }[] = [];
  for (const path of files) {
    if (!IMAGE.test(path)) continue;
    try {
      const data = new Uint8Array(readFileSync(join(root, path)));
      out.push({ path, bytes: data.length, data });
    } catch {
      /* listed but deleted from the working tree */
    }
  }
  return out;
}

const TEXT_SKIP = (path: string) =>
  path === "pnpm-lock.yaml" ||
  path === "e2e/pnpm-lock.yaml" ||
  /(^|\/)(\.next|node_modules)\//.test(path);

/** Text contents of a file list: skips the lockfile, the .next and node_modules trees, and binary files. */
export function readRepoTexts(
  root: string,
  files: string[],
): { path: string; text: string }[] {
  const out: { path: string; text: string }[] = [];
  for (const path of files) {
    if (TEXT_SKIP(path)) continue;
    let buf: Buffer;
    try {
      buf = readFileSync(join(root, path));
    } catch {
      continue; // listed but deleted from the working tree, or a directory entry
    }
    if (buf.includes(0)) continue; // binary
    out.push({ path, text: buf.toString("utf8") });
  }
  return out;
}

export async function loadSourceContext(
  root: string,
  opts: {
    terms?: Terms;
    env?: Record<string, string | undefined>;
    walk?: boolean; // list files by walking `root`, never through git
  } = {},
): Promise<SourceContext> {
  const procEnv = opts.env ?? process.env;
  const terms = opts.terms ?? loadTerms(procEnv);
  const [
    site,
    exp,
    ach,
    creator,
    now,
    timeline,
    tour,
    facts,
    projects,
    pages,
    skills,
  ] = await Promise.all([
    load<typeof M_site>(root, "content/site.ts"),
    load<typeof M_experience>(root, "content/experience.ts"),
    load<typeof M_achievements>(root, "content/achievements.ts"),
    load<typeof M_creator>(root, "content/creator.ts"),
    load<typeof M_now>(root, "content/now.ts"),
    load<typeof M_timeline>(root, "content/timeline.ts"),
    load<typeof M_tour>(root, "content/tour.ts"),
    load<typeof M_facts>(root, "content/facts.ts"),
    load<typeof M_projects>(root, "content/projects.ts"),
    load<typeof M_pages>(root, "content/pages.ts"),
    load<typeof M_skills>(root, "content/skills.ts"),
  ]);
  const content: ContentBundle = {
    profile: site.profile,
    copy: site.copy,
    projects: projects.projects,
    experience: exp.experience,
    education: exp.education,
    achievements: ach.achievements,
    channels: creator.channels,
    reels: creator.reels,
    now: now.now,
    timeline: timeline.timeline,
    tour: tour.tour,
    pages: pages.pages,
    skills: skills.skills,
    facts: facts.facts,
  };
  const { files: repoFiles, mode: repoMode } = listRepoFilesWithMode(root, {
    walk: opts.walk,
  });
  return {
    content,
    mdx: await readMdx(root),
    publicFiles: await listPublic(root),
    repoFiles,
    repoMode,
    repoImages: readRepoImages(root, repoFiles),
    repoTexts: readRepoTexts(root, repoFiles),
    terms,
    env: guardEnv(procEnv),
  };
}
