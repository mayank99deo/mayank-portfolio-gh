// Which section the reader is in: the last one whose top has passed the line, else the first. Pure.
export function activeSection(
  tops: readonly { id: string; top: number }[],
  line: number,
): string | undefined {
  let found: string | undefined;
  for (const t of tops) if (t.top <= line) found = t.id;
  return found ?? tops[0]?.id;
}
