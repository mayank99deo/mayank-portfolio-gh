// The /creator page as plain data, from /content. Server only: islands never import this module.
import { channels, reels } from "../../content/creator.ts";
import type { FactId } from "../../content/facts.ts";
import type {
  Channel,
  Project,
  Reel,
  Workflow,
} from "../../content/schema.ts";
import { getProject } from "./content.ts";

export type ChannelRow = Channel & { chip?: FactId; dm: boolean };

/** The channel whose tile is his wall, and the channel that carries a quiet fact chip. */
const DM = "digital-mayank";
const CHIPS: Record<string, FactId> = { knowai: "knowai" };

export function studioPage(): {
  project: Project;
  channels: ChannelRow[];
  reels: Reel[];
  workflow: Workflow;
} {
  const project = getProject("studio");
  const workflow = project?.actions?.[0];
  if (!project || !workflow)
    throw new Error("studio: the studio project needs a make-a-reel workflow");
  return {
    project,
    channels: channels.map((c) => ({
      ...c,
      chip: CHIPS[c.slug],
      dm: c.slug === DM,
    })),
    reels,
    workflow,
  };
}
