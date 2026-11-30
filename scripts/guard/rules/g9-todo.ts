import { redactorFor } from "./scan.ts";
import type { DistContext, DistRule, Violation } from "../types.ts";

/** Visible text only: script, style, comments and tags removed. */
export function visibleText(html: string): string {
  return html
    .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<[^>]*>/g, " ");
}

export const g9: DistRule = (ctx: DistContext): Violation[] => {
  const redact = redactorFor(ctx.terms);
  const level = ctx.env === "production" ? "fail" : "warn";
  const out: Violation[] = [];
  for (const p of ctx.pages) {
    const text = visibleText(p.html);
    for (const word of ["TODO", "CONFIRM"]) {
      if (new RegExp(`\\b${word}\\b`).test(text))
        out.push({
          rule: "G9",
          level,
          file: redact(`page ${p.route}`),
          path: "visible text",
          detail: `contains ${word}`,
        });
    }
  }
  return out;
};
