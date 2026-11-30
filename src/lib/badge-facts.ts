// Badge art that prints a number takes it from the words that carry it in /content, never from the art itself.

/** The ordinal in a phrase ("1st", "96th"), split so the art can set the suffix smaller. */
export function ordinalIn(text: string): { n: string; suffix: string } | undefined {
  const m = /\b(\d+)(st|nd|rd|th)\b/.exec(text);
  return m ? { n: m[1], suffix: m[2] } : undefined;
}

/**
 * A sticker's accessible name: "Badge: title", plus any words printed on its art (WCAG 2.5.3, label in name). When
 * the printed words come from a fact, the fact's whole value is used ("96th percentile" rather than "96th").
 */
export function badgeName(badge: string, title: string, printed?: string, value?: string): string {
  const name = `${badge}: ${title}`;
  if (!printed || title.includes(printed)) return name;
  return `${name}, ${value?.includes(printed) ? value : printed}`;
}
