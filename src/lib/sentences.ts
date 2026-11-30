// Small pure sentence builders over strings from /content. No content import, so a test (and the guard) can load it.

/** "I post as A, B and C." */
export function channelsSentence(names: string[]): string {
  if (names.length === 0) return "";
  if (names.length === 1) return `I post as ${names[0]}.`;
  const head = names.slice(0, -1).join(", ");
  return `I post as ${head} and ${names[names.length - 1]}.`;
}

export type HeadlineMark = "strike" | "highlight";
export interface HeadlineRun {
  text: string;
  mark?: HeadlineMark;
}
/** A stretch of the headline: a quoted phrase (kept on one line on desktop) or the words between quotes. */
export interface HeadlinePart {
  quote: boolean;
  runs: HeadlineRun[];
}

/**
 * The README headline split for its two marks: the red-pen strike and the yellow highlighter. Each mark's words must
 * appear exactly once (two strikes would break the design's mark budget), and every character of the title is kept.
 */
export function headlineParts(title: string, strike: string, highlight: string): HeadlinePart[] {
  const marks: [HeadlineMark, string][] = [
    ["strike", strike],
    ["highlight", highlight],
  ];
  for (const [mark, words] of marks)
    if (!words || title.split(words).length !== 2)
      throw new Error(`headline: the ${mark} words must appear exactly once`);
  return title
    .split(/(“[^”]*”)/)
    .filter(Boolean)
    .map((piece) => {
      let runs: HeadlineRun[] = [{ text: piece }];
      for (const [mark, words] of marks)
        runs = runs.flatMap((r) => {
          const at = r.mark ? -1 : r.text.indexOf(words);
          if (at < 0) return [r];
          const before = r.text.slice(0, at);
          const after = r.text.slice(at + words.length);
          return [
            ...(before ? [{ text: before }] : []),
            { text: words, mark },
            ...(after ? [{ text: after }] : []),
          ];
        });
      return { quote: piece.startsWith("“"), runs };
    });
}
