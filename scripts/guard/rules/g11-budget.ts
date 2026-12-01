import type { DistContext, DistRule, Violation } from "../types.ts";

export const g11: DistRule = (ctx: DistContext): Violation[] => {
  const limit = ctx.budget.baselineGzBytes + ctx.budget.ownGzBytes;
  if (ctx.homeScriptsGzBytes <= limit) return [];
  return [
    {
      rule: "G11",
      // A warning, not a failure (Mayank, 2026-12-01: no strict speed limits on a personal site).
      level: "warn",
      file: "page /",
      path: "scripts",
      detail: `${ctx.homeScriptsGzBytes} gz bytes exceeds budget ${limit}`,
    },
  ];
};
