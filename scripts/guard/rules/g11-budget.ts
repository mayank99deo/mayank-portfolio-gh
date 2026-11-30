import type { DistContext, DistRule, Violation } from "../types.ts";

export const g11: DistRule = (ctx: DistContext): Violation[] => {
  const limit = ctx.budget.baselineGzBytes + ctx.budget.ownGzBytes;
  if (ctx.homeScriptsGzBytes <= limit) return [];
  return [
    {
      rule: "G11",
      level: "fail",
      file: "page /",
      path: "scripts",
      detail: `${ctx.homeScriptsGzBytes} gz bytes exceeds budget ${limit}`,
    },
  ];
};
