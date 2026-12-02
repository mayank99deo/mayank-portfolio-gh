// The /now board as plain data, from /content. Server only.
import { now } from "../../content/now.ts";
import { getProject } from "./content.ts";
import { whenLabel } from "./dates.ts";
import type { NowItem, Track } from "../../content/schema.ts";

export interface BoardCard {
  title: string;
  track?: Track;
  /** The day, month or year it started, as printed. */
  since?: string;
  href?: string;
  /** The project's own disclaimer ("Not financial advice"), which travels with it onto every card. */
  disclaimer?: string;
}

const ORDER: NowItem["column"][] = ["up-next", "in-progress", "shipped"];

export function boardColumns(): {
  key: NowItem["column"];
  items: BoardCard[];
}[] {
  return ORDER.map((key) => ({
    key,
    items: now.items
      .filter((i) => i.column === key)
      .map((i) => ({
        title: i.title,
        track: i.track,
        since: i.since ? whenLabel(i.since) : undefined,
        href: i.project ? `/work/${i.project}` : undefined,
        disclaimer: i.project
          ? getProject(i.project)?.disclaimer
          : undefined,
      })),
  }));
}
