import { compileBlanker, compileTerms, mask } from "./terms.ts";
import { identifierViolations } from "./rules/g14-identifiers.ts";
import type { Terms, Violation } from "./types.ts";

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The message as git stores it: everything from the scissors line down goes, then every comment line. */
export function stripComments(message: string, commentChar: string): string {
  const c = escapeRe(commentChar);
  // `commit -v` appends the diff below this line.
  const cut = new RegExp(`^${c} -+ >8 -+$`, "m").exec(message);
  const text = cut ? message.slice(0, cut.index) : message;
  return text
    .split("\n")
    .filter((l) => !l.startsWith(commentChar))
    .join("\n");
}

/**
 * Every list (scoped, everywhere, employer, public) plus the identifier patterns, over a commit message.
 * `commentChar` (default "#") drops git's comment lines first, as git does; null scans the text verbatim
 * (the pre-push hook reads stored messages, where nothing is a comment any more).
 */
export function scanMessage(
  message: string,
  terms: Terms,
  opts: { commentChar?: string | null } = {},
): Violation[] {
  const commentChar = opts.commentChar === undefined ? "#" : opts.commentChar;
  const text =
    commentChar === null ? message : stripComments(message, commentChar);
  const always = compileTerms([
    ...terms.everywhere,
    ...terms.employer,
    ...terms.publicEverywhere,
  ]);
  const scoped = compileTerms(terms.scoped);
  const allow = compileBlanker(terms.scopedCodeAllow);
  const scopedText = text.split("\n").map(allow).join("\n");
  const hits = [...always(text), ...scoped(scopedText)];
  const out: Violation[] = hits.map((hit) => ({
    rule: "G15" as const,
    level: "fail" as const,
    file: "(commit message)",
    path: "message",
    detail: mask(hit),
  }));
  out.push(...identifierViolations("G15", "(commit message)", "message", text));
  return out;
}
