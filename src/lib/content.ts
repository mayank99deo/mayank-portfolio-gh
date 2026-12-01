// Pure selectors over /content. No Next imports and no server-only: Node loads this file natively for tests and the guard.
import { projects } from "../../content/projects.ts";
import { now } from "../../content/now.ts";
import { experience } from "../../content/experience.ts";
import { facts } from "../../content/facts.ts";
import type { FactId } from "../../content/facts.ts";
import type { Fact, Link, NowItem, Project } from "../../content/schema.ts";

export type Env = "production" | "preview" | "development";

const all: Project[] = projects;

export function getProjects(): Project[] {
  return all.filter((p) => !p.draft).sort((a, b) => a.order - b.order);
}

export function getTopLevelProjects(): Project[] {
  return getProjects().filter((p) => !p.parent);
}

export function getFeatured(): Project[] {
  return getProjects().filter((p) => p.featured);
}

export function getProject(slug: string): Project | undefined {
  return getProjects().find((p) => p.slug === slug);
}

export function getFact(id: FactId): Fact {
  return facts[id];
}

export function renderableLinks(links: Link[], env: Env): Link[] {
  return env === "production" ? links.filter((l) => !l.confirm) : links;
}

export function workCount(): number {
  return getTopLevelProjects().length;
}

export function getStatus(): NowItem | undefined {
  return now.items.find((i) => i.column === "in-progress");
}

/** The employer entry that ends "present", e.g. "Executive Engineer, Product & R&D (BIM) at Pinnacle Infotech". */
export function currentRole(): string {
  const e = experience.find((x) => x.framing === "employer" && x.dates.end === "present");
  return e ? `${e.role} at ${e.org}` : "";
}

/** The first "up-next" item on the now board. */
export function nextStation(): (NowItem & { disclaimer?: string }) | undefined {
  const item = now.items.find((i) => i.column === "up-next");
  if (!item) return undefined;
  const disclaimer = item.project ? getProject(item.project)?.disclaimer : undefined;
  return disclaimer ? { ...item, disclaimer } : item;
}
