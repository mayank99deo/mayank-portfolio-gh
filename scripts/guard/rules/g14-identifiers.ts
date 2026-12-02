import { collectText } from "../text.ts";
import {
  IDENTIFIER_LABEL,
  approvedPhoneHits,
  findIdentifiers,
  redactIdentifiers,
} from "../identifiers.ts";
import { CONTENT_FILE, redactorFor } from "./scan.ts";
import type {
  DistContext,
  DistRule,
  RuleId,
  SourceContext,
  SourceRule,
  Terms,
  Violation,
} from "../types.ts";

/** Masks private terms and identifiers in a file name or path. */
export function locationRedactor(terms: Terms): (text: string) => string {
  const redactTerms = redactorFor(terms);
  return (text: string) => redactIdentifiers(redactTerms(text));
}

/** One violation per identifier hit; the detail names the kind only, never the value. */
export function identifierViolations(
  rule: RuleId,
  file: string,
  path: string,
  text: string,
): Violation[] {
  return findIdentifiers(text).map((h) => ({
    rule,
    level: "fail" as const,
    file,
    path,
    detail: IDENTIFIER_LABEL[h.kind],
  }));
}

export const g14: SourceRule = (ctx: SourceContext): Violation[] => {
  const redact = locationRedactor(ctx.terms);
  const out: Violation[] = [];
  for (const [key, value] of Object.entries(ctx.content)) {
    const file = redact(CONTENT_FILE[key] ?? `content/${key}`);
    for (const { path, text } of collectText(value, key))
      out.push(...identifierViolations("G14", file, redact(path), text));
  }
  for (const [slug, source] of Object.entries(ctx.mdx))
    out.push(
      ...identifierViolations(
        "G14",
        redact(`content/case-studies/${slug}.mdx`),
        "mdx",
        source,
      ),
    );
  return out;
};

/**
 * The only routes that may carry the approved phone number (their pages, payloads and bodies): in .next/server/app
 * for local and CI builds, and in .next/output/functions for Vercel's Build Output (`<route>.prerender-fallback.*`).
 */
export const PHONE_ROUTES = ["contact", "resume"] as const;
const PHONE_PATH = new RegExp(
  `^\\.next/(?:server/app|output/functions)/(?:${PHONE_ROUTES.join("|")})[./]`,
);

export const g14Dist: DistRule = (ctx: DistContext): Violation[] => {
  const redact = locationRedactor(ctx.terms);
  return ctx.texts.flatMap((t) => [
    ...identifierViolations("G14", redact(t.path), "output", t.text),
    ...(approvedPhoneHits(t.text) > 0 && !PHONE_PATH.test(t.path)
      ? [
          {
            rule: "G14" as const,
            level: "fail" as const,
            file: redact(t.path),
            path: "output",
            detail: "approved phone outside /contact and /resume",
          },
        ]
      : []),
  ]);
};
