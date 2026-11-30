// Badge art that prints a number takes it from the words that carry it in /content, never from the art itself.

/** The ordinal in a phrase ("1st", "96th"), split so the art can set the suffix smaller. */
export function ordinalIn(text: string): { n: string; suffix: string } | undefined {
  const m = /\b(\d+)(st|nd|rd|th)\b/.exec(text);
  return m ? { n: m[1], suffix: m[2] } : undefined;
}
