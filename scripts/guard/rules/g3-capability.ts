import { redactorFor } from "./scan.ts";
import { projectLinks } from "./links.ts";
import type { SourceContext, SourceRule, Violation } from "../types.ts";

const ALLOWED_LINK = "https://elecbim.vercel.app";

export const g3: SourceRule = (ctx: SourceContext): Violation[] => {
  const redact = redactorFor(ctx.terms);
  const out: Violation[] = [];
  const fail = (path: string, detail: string) =>
    out.push({
      rule: "G3",
      level: "fail",
      file: "content/projects.ts",
      path: redact(path),
      detail,
    });
  ctx.content.projects.forEach((p, i) => {
    if (p.confidentiality !== "capability-only") return;
    const base = `projects[${i}]`;
    p.media.forEach((m, j) => {
      if (m.public !== true) fail(`${base}.media[${j}]`, "media is not public");
    });
    for (const key of ["issues", "commits", "releases"] as const) {
      if (p[key] && p[key].length > 0)
        fail(
          `${base}.${key}`,
          `${key} not allowed on a capability-only project`,
        );
    }
    for (const l of projectLinks(p, i)) {
      if (l.value.href.replace(/\/+$/, "") !== ALLOWED_LINK)
        fail(l.path, "link not on the capability-only allowlist");
    }
  });
  return out;
};
