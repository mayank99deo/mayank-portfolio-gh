// The pinned cards as plain data: what each card says, from /content. Server only: the track switcher island gets
// slugs and track lists, never this module (it reads content).
import { getFact } from "./content.ts";
import { shownLinks } from "./github.ts";
import type { FactId } from "../../content/facts.ts";
import type { Project, Track } from "../../content/schema.ts";

export { orderFor } from "./track-order.ts";
export type { TrackKey } from "./track-order.ts";

export interface CardModel {
  slug: string;
  /** The repo's name, as GitHub would show it. */
  name: string;
  label: { text: string; live: boolean };
  icon: "repo" | "lock" | "play";
  summary: string;
  tracks: Track[];
  chip?: string;
  /** The chip's fact is one of the quieter ones (display "subtle"). */
  quiet?: boolean;
  diff?: { file: string; before: string[]; after: string[] };
  /** Only for repos that are public (or a public archive). */
  source?: { href: string };
  /** A short info line under the summary (the project's disclaimer). */
  note?: string;
  href: string;
}

/** The label on a card. The first rule that fits wins; "live" is the one with the LED. */
export function stateLabel(p: Project): { text: string; live: boolean } {
  const label = (text: string, live = false) => ({ text, live });
  if (p.confidentiality === "capability-only") return label("Internal");
  if (p.framing === "past-role") return label("Past role");
  if (p.status === "archived")
    return label(
      p.repo.visibility === "public-archive" ? "Public archive" : "Archived",
    );
  if (p.framing === "collab" && p.builtFor)
    return label(`Built for ${p.builtFor}`);
  if (p.framing === "open-source")
    return label(
      p.status === "in-progress" ? "Open source, in progress" : "Open source",
    );
  if (p.framing === "side-project") return label("Side project");
  if (p.status === "live") return label("Live", true);
  if (p.status === "pilot") return label("Pilot");
  return label("In progress");
}

/** "800+ users": the fact's value, then its short label (or its label). */
export function chipText(id: FactId): string {
  const f = getFact(id);
  return `${f.value} ${f.short ?? f.label}`;
}

function icon(p: Project): CardModel["icon"] {
  if (p.confidentiality === "capability-only") return "lock";
  return p.framing === "creator" ? "play" : "repo";
}

function source(p: Project): CardModel["source"] {
  if (p.repo.visibility !== "public" && p.repo.visibility !== "public-archive")
    return undefined;
  const link = shownLinks(p.links).find((l) => l.kind === "repo");
  return link ? { href: link.href } : undefined;
}

export function cardModel(p: Project): CardModel {
  const d = p.diffs?.[0];
  return {
    slug: p.slug,
    name: p.repo.name,
    label: stateLabel(p),
    icon: icon(p),
    summary: p.summary ?? p.oneLiner,
    tracks: p.tracks,
    chip: p.chip ? chipText(p.chip) : undefined,
    quiet: p.chip && getFact(p.chip).display === "subtle" ? true : undefined,
    // The diff's facts stay off Home: its numbers show on the project page.
    diff: d ? { file: d.file, before: d.before, after: d.after } : undefined,
    source: source(p),
    note: p.disclaimer,
    href: `/work/${p.slug}`,
  };
}
