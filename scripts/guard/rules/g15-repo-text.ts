import { compileBlanker, compileTerms, mask } from "../terms.ts";
import { findIdentifiers } from "../identifiers.ts";
import { identifierViolations, locationRedactor } from "./g14-identifiers.ts";
import type { SourceContext, SourceRule, Violation } from "../types.ts";

/** Where the scoped list applies to whole files. content/ stays with G1, which knows each item's scope. */
export function inScopedArea(path: string): boolean {
  return /^(src|scripts|\.github)\//.test(path) || /^[^/]+\.md$/i.test(path);
}

export const PUBLIC_LIST_FILE = "scripts/guard/terms.public.ts";

// A directive string such as "use strict" that starts a line carries no prose. It may end in ";" and a trailing
// line comment; only the directive itself is blanked, so the comment is still checked.
const DIRECTIVE = /^([ \t]*)(["'])use [a-z]+\2;?(?=[ \t]*(?:\/\/.*)?$)/gm;

/** The public word list file, with its own quoted entries blanked so the rest of it is still checked. */
function withoutPublicEntries(text: string, entries: string[]): string {
  const set = new Set(entries);
  return text.replace(/"([^"\n]*)"/g, (m, s: string) =>
    set.has(s) ? '""' : m,
  );
}

/** "line N" for the first line where a term matches on its own, else the match spans lines. */
function lineOf(lines: string[], term: string): string {
  const match = compileTerms([term]);
  const i = lines.findIndex((l) => match(l).length > 0);
  return i >= 0 ? `line ${i + 1}` : "(spans lines)";
}

export const g15: SourceRule = (ctx: SourceContext): Violation[] => {
  const t = ctx.terms;
  const redact = locationRedactor(t);
  const always = compileTerms([...t.everywhere, ...t.employer]);
  const pub = compileTerms(t.publicEverywhere);
  const scoped = compileTerms(t.scoped);
  // Private allow phrases (ordinary code vocabulary) are blanked line by line before the scoped scan only.
  const allow = compileBlanker(t.scopedCodeAllow);
  const publicEntries = [...t.publicEverywhere, ...t.buzzwords];
  const out: Violation[] = [];

  // File names are public too: every list applies to every path.
  for (const path of ctx.repoFiles) {
    const hits = [...always(path), ...pub(path), ...scoped(allow(path))];
    for (const hit of new Set(hits))
      out.push({
        rule: "G15",
        level: "fail",
        file: redact(path),
        path: "(file name)",
        detail: mask(hit),
      });
  }

  for (const { path, text } of ctx.repoTexts) {
    const file = redact(path);
    const lines = text.split("\n");
    const termFail = (hit: string, where: string[]) =>
      out.push({
        rule: "G15",
        level: "fail",
        file,
        path: lineOf(where, hit),
        detail: mask(hit),
      });

    for (const hit of always(text)) termFail(hit, lines);
    if (path !== PUBLIC_LIST_FILE)
      for (const hit of pub(text)) termFail(hit, lines);
    if (inScopedArea(path)) {
      let body = text.replace(DIRECTIVE, "$1");
      if (path === PUBLIC_LIST_FILE)
        body = withoutPublicEntries(body, publicEntries);
      const bodyLines = body.split("\n").map(allow);
      for (const hit of scoped(bodyLines.join("\n"))) termFail(hit, bodyLines);
    }

    const perLine = lines.flatMap((l, i) =>
      identifierViolations("G15", file, `line ${i + 1}`, l),
    );
    out.push(...perLine);
    for (let k = perLine.length; k < findIdentifiers(text).length; k++)
      out.push({
        rule: "G15",
        level: "fail",
        file,
        path: "(spans lines)",
        detail: "identifier across a line break",
      });
  }
  return out;
};
