import { redactorFor } from "./scan.ts";
import type { SourceContext, SourceRule, Violation } from "../types.ts";

export const g13: SourceRule = (ctx: SourceContext): Violation[] => {
  const redact = redactorFor(ctx.terms);
  const out: Violation[] = [];
  for (const path of ctx.repoFiles) {
    const base = path.split("/").pop() ?? path;
    let why = "";
    if (/(^|\/)private\//.test(path)) why = "private folder file in the repo";
    else if (/(^|\/)\.superpowers(\/|$)/.test(path))
      why = "agent notes folder file in the repo";
    else if (/brief/i.test(path)) why = "brief-named file in the repo";
    else if (base.startsWith(".env") && base !== ".env.example")
      why = "env file in the repo";
    if (why)
      out.push({
        rule: "G13",
        level: "fail",
        file: redact(path),
        path: "(file)",
        detail: why,
      });
  }
  // The pre-push hook builds its tree with `git archive`; export-ignore would hide files from it.
  for (const t of ctx.repoTexts) {
    const base = t.path.split("/").pop() ?? t.path;
    if (base === ".gitattributes" && /(^|\s)export-ignore\b/.test(t.text))
      out.push({
        rule: "G13",
        level: "fail",
        file: redact(t.path),
        path: "(file)",
        detail: "export-ignore in .gitattributes can hide files from git archive",
      });
  }
  return out;
};
