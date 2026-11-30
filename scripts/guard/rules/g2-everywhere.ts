import { CONTENT_FILE, scan } from "./scan.ts";
import type { Source } from "./scan.ts";
import { compileTerms, mask } from "../terms.ts";
import { redactorFor } from "./scan.ts";
import type {
  DistContext,
  DistRule,
  SourceContext,
  SourceRule,
  Violation,
} from "../types.ts";

export const g2: SourceRule = (ctx: SourceContext): Violation[] => {
  const sources: Source[] = Object.entries(ctx.content).map(([key, value]) => ({
    file: CONTENT_FILE[key] ?? `content/${key}`,
    root: key,
    value,
  }));
  for (const [slug, source] of Object.entries(ctx.mdx)) {
    sources.push({
      file: `content/case-studies/${slug}.mdx`,
      root: "mdx",
      value: source,
    });
  }
  const terms = [
    ...ctx.terms.publicEverywhere,
    ...ctx.terms.everywhere,
    ...ctx.terms.employer,
  ];
  return scan("G2", terms, sources, ctx.terms);
};

export const g2Dist: DistRule = (ctx: DistContext): Violation[] => {
  const match = compileTerms([
    ...ctx.terms.publicEverywhere,
    ...ctx.terms.everywhere,
    ...ctx.terms.employer,
  ]);
  const redact = redactorFor(ctx.terms);
  const out: Violation[] = [];
  for (const t of ctx.texts) {
    for (const hit of match(t.text)) {
      out.push({
        rule: "G2",
        level: "fail",
        file: redact(t.path),
        path: "output",
        detail: mask(hit),
      });
    }
  }
  return out;
};
