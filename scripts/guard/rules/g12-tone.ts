import { CONTENT_FILE, scan } from "./scan.ts";
import type { Source } from "./scan.ts";
import type { SourceContext, SourceRule, Violation } from "../types.ts";

export const g12: SourceRule = (ctx: SourceContext): Violation[] => {
  const sources: Source[] = Object.entries(ctx.content).map(([key, value]) => ({
    file: CONTENT_FILE[key] ?? `content/${key}`,
    root: key,
    value,
  }));
  for (const [slug, source] of Object.entries(ctx.mdx))
    sources.push({
      file: `content/case-studies/${slug}.mdx`,
      root: "mdx",
      value: source,
    });
  return scan("G12", ctx.terms.buzzwords, sources, ctx.terms).map((v) => ({
    ...v,
    level: "warn" as const,
  }));
};
