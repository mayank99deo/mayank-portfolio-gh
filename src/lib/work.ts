// The /work list as plain data, from /content. Server only: the filter island never imports this module.
import { cardModel } from "./cards.ts";
import type { CardModel } from "./cards.ts";
import { getFeatured, getTopLevelProjects } from "./content.ts";
import { periodLabel } from "./dates.ts";
import { typeOf } from "./work-filter.ts";
import type { TypeKey } from "./work-filter.ts";
import type { Project } from "../../content/schema.ts";

export type WorkCard = CardModel & { group: TypeKey; period?: string };

/** The small builds and college work that sit on the Archive shelf instead of the grid. */
export function isArchiveShelf(p: Project): boolean {
  return p.framing === "personal" && p.status === "archived";
}

function workCard(p: Project): WorkCard {
  return {
    ...cardModel(p),
    group: typeOf(p.framing),
    period:
      p.period ??
      (p.dates ? periodLabel(p.dates.start, p.dates.end) : undefined),
  };
}

/** Grid: the six pinned, in order, then the other top-level projects by order. Archive: the shelf. */
export function workList(): { grid: WorkCard[]; archive: WorkCard[] } {
  const featured = getFeatured().filter((p) => !p.parent);
  const slugs = new Set(featured.map((p) => p.slug));
  const rest = getTopLevelProjects().filter(
    (p) => !slugs.has(p.slug) && !isArchiveShelf(p),
  );
  return {
    grid: [...featured, ...rest].map(workCard),
    archive: getTopLevelProjects().filter(isArchiveShelf).map(workCard),
  };
}
