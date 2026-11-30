// Small pure sentence builders over strings from /content. No content import, so a test (and the guard) can load it.

/** "I post as A, B and C." */
export function channelsSentence(names: string[]): string {
  if (names.length === 0) return "";
  if (names.length === 1) return `I post as ${names[0]}.`;
  const head = names.slice(0, -1).join(", ");
  return `I post as ${head} and ${names[names.length - 1]}.`;
}
