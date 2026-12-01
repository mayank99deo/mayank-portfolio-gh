// Home's ledger and reel cards as plain data, from /content. Server only: islands never import this module, because it
// reads content (src/lib/islands.test.ts forbids it).
import { copy } from "../../content/site.ts";
import { channels } from "../../content/creator.ts";
import { facts } from "../../content/facts.ts";
import type { NumberRow } from "../../content/schema.ts";

export interface LedgerRow {
  /** The fact's value, or the prefix of it that the content chose (e.g. "40–50"). */
  big: string;
  text: string;
  href: string;
  link: string;
  quiet: boolean;
}

/** The numbers ledger, in content order, with the quiet rows (KnowAi) moved to the end of the page. */
export function ledgerRows(
  rows: readonly NumberRow[] = copy.numbers,
): LedgerRow[] {
  const out = rows.map((r): LedgerRow => {
    const value = facts[r.fact].value;
    if (r.big !== undefined && !value.startsWith(r.big))
      throw new Error(
        `ledger: "${r.big}" is not the start of the ${r.fact} fact`,
      );
    return {
      big: r.big ?? value,
      text: r.text,
      href: r.href,
      link: r.link,
      quiet: r.quiet === true,
    };
  });
  return [...out.filter((r) => !r.quiet), ...out.filter((r) => r.quiet)];
}

/** "Build an app with *AI*, step by step": the words around the one marked word, and the word itself. */
export function splitEmphasis(caption: string): {
  before: string;
  em: string;
  after: string;
} {
  const parts = caption.split("*");
  if (parts.length !== 3 || !/^[^\s*]+$/.test(parts[1]))
    throw new Error(`reel caption needs exactly one *marked* word: ${caption}`);
  return { before: parts[0], em: parts[1], after: parts[2] };
}

/** The Digital Mayank channel: its tile is his wall, with the one lime word. */
const DM = "digital-mayank";

export interface ReelCardModel {
  slug: string;
  name: string;
  before: string;
  em: string;
  after: string;
  href: string;
  dm: boolean;
}

/** The four kraft mock-ups (no embeds until his reel links arrive), each named by its channel. */
export function reelCards(): ReelCardModel[] {
  return copy.reels.map((r) => {
    const ch = channels.find((c) => c.slug === r.channel);
    if (!ch)
      throw new Error(`reel card: no channel "${r.channel}" in creator.ts`);
    return {
      slug: ch.slug,
      name: ch.name,
      ...splitEmphasis(r.caption),
      href: r.href,
      dm: ch.slug === DM,
    };
  });
}
