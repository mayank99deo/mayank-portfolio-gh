// A repository page as plain data: which sections it has, its banner and buttons, the About side and its neighbours.
// Server only: islands never import this module, because it reads content (src/lib/islands.test.ts forbids it).
import { getProjects, getTopLevelProjects } from "./content.ts";
import { stateLabel } from "./cards.ts";
import { periodLabel } from "./dates.ts";
import { shownLinks } from "./github.ts";
import { caseSheet } from "./sheets.ts";
import type { Sheet } from "./sheets.ts";
import { TRACK_LABEL } from "./track-order.ts";
import { channels } from "../../content/creator.ts";
import type { FactId } from "../../content/facts.ts";
import type { Link, Project } from "../../content/schema.ts";

export type RepoSectionId =
  "readme" | "tools" | "how-it-works" | "before-after" | "ideas" | "milestones";

/** Same shape as the shell's SectionTab; the icon names are Octicons. */
export interface RepoTab {
  id: RepoSectionId;
  label: string;
  icon: "book" | "folder" | "workflow" | "file" | "issue" | "milestone";
  count?: number;
}

export interface RepoSide {
  about: string;
  topics: string[];
  rows: { label: string; value: string }[];
  outcomes: FactId[];
  links: Link[];
}

export interface RepoPage {
  project: Project;
  label: { text: string; live: boolean };
  icon: "repo" | "lock" | "play";
  tabs: RepoTab[];
  banner?: "archived" | "internal";
  primary?: { label: string; href?: string };
  source?: string;
  side: RepoSide;
  folders: Project[];
  prev?: { slug: string; name: string };
  next?: { slug: string; name: string };
  sheet: Sheet;
}

const isPublicRepo = (p: Project) =>
  p.repo.visibility === "public" || p.repo.visibility === "public-archive";

/** The "Source" button: only a repo that is public, or a public archive. */
function sourceOf(p: Project): string | undefined {
  if (!isPublicRepo(p)) return undefined;
  return shownLinks(p.links).find((l) => l.kind === "repo")?.href;
}

/** The one filled button. The first rule that fits wins. */
function primaryOf(p: Project): RepoPage["primary"] {
  const demo = shownLinks(p.links).find((l) => l.kind === "demo");
  if (p.confidentiality === "capability-only")
    return demo ? { label: "Public demo", href: demo.href } : undefined;
  const site = shownLinks(p.links).find((l) => l.kind === "site");
  if (site && p.status === "live")
    return { label: "Visit site", href: site.href };
  if (p.framing === "creator") {
    const channel = channels.some((c) => c.slug === p.slug);
    return {
      label: "See it in the studio",
      href: channel ? `/creator#${p.slug}` : "/creator",
    };
  }
  if (p.deployments?.some((d) => d.env === "archive" && d.state === "inactive"))
    return { label: "Site archived" };
  return undefined;
}

/** The About side: what it is, its stack (or topics), the facts about it, its numbers and links. */
export function sideOf(p: Project): RepoSide {
  const rows: RepoSide["rows"] = [
    { label: "Status", value: stateLabel(p).text },
  ];
  const period =
    p.period ?? (p.dates ? periodLabel(p.dates.start, p.dates.end) : undefined);
  if (period) rows.push({ label: "Period", value: period });
  if (p.role && (p.framing === "employer" || p.framing === "past-role"))
    rows.push({ label: "Role", value: p.role });
  if (p.framing === "collab" && p.builtFor)
    rows.push({ label: "Built for", value: p.builtFor });
  rows.push({
    label: "Tracks",
    value: p.tracks.map((t) => TRACK_LABEL[t]).join(", "),
  });
  return {
    about: p.oneLiner,
    topics: p.stack.length ? p.stack : p.repo.topics,
    rows,
    outcomes: p.outcomes.map((o) => o.fact),
    // the repo link is the header's Source button, and the primary button's link is not repeated here
    links: shownLinks(p.links).filter(
      (l) => l.kind !== "repo" && l.href !== primaryOf(p)?.href,
    ),
  };
}

function tabsOf(p: Project, folders: Project[]): RepoTab[] {
  const internal = p.confidentiality === "capability-only";
  const ideas = (p.issues ?? []).filter((i) => i.state === "open").length;
  const milestones = p.releases?.length ?? 0;
  const tabs: RepoTab[] = [{ id: "readme", label: "README", icon: "book" }];
  if (internal && folders.length)
    tabs.push({
      id: "tools",
      label: "Tools",
      icon: "folder",
      count: folders.length,
    });
  if (p.actions?.length)
    tabs.push({ id: "how-it-works", label: "How it works", icon: "workflow" });
  if (p.diffs?.length)
    tabs.push({ id: "before-after", label: "Before → after", icon: "file" });
  // capability-only work shows diagrams only: no ideas, no milestones
  if (!internal && ideas)
    tabs.push({ id: "ideas", label: "Ideas", icon: "issue", count: ideas });
  if (!internal && milestones)
    tabs.push({
      id: "milestones",
      label: "Milestones",
      icon: "milestone",
      count: milestones,
    });
  return tabs;
}

export function repoSlugs(): string[] {
  return getTopLevelProjects().map((p) => p.slug);
}

/** A top-level project's page; undefined for sub-projects and unknown slugs. `all` is for tests. */
export function repoPage(
  slug: string,
  all: Project[] = getProjects(),
): RepoPage | undefined {
  const top = all.filter((p) => !p.parent).sort((a, b) => a.order - b.order);
  const i = top.findIndex((p) => p.slug === slug);
  if (i < 0) return undefined;
  const p = top[i];
  const folders =
    p.confidentiality === "capability-only"
      ? all.filter((c) => c.parent === p.slug).sort((a, b) => a.order - b.order)
      : [];
  const near = (q: Project | undefined) =>
    q ? { slug: q.slug, name: q.repo.name } : undefined;
  const banner: RepoPage["banner"] =
    p.confidentiality === "capability-only"
      ? "internal"
      : p.repo.visibility === "public-archive"
        ? "archived"
        : undefined;
  return {
    project: p,
    label: stateLabel(p),
    icon:
      p.confidentiality === "capability-only"
        ? "lock"
        : p.framing === "creator"
          ? "play"
          : "repo",
    tabs: tabsOf(p, folders),
    banner,
    primary: primaryOf(p),
    source: sourceOf(p),
    side: sideOf(p),
    folders,
    prev: near(top[i - 1]),
    next: near(top[i + 1]),
    sheet: caseSheet(p.repo.name, p.order),
  };
}
