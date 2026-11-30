import { redactorFor } from "./scan.ts";
import type { SourceContext, SourceRule, Violation } from "../types.ts";

export const g4: SourceRule = (ctx: SourceContext): Violation[] => {
  const { facts } = ctx.content;
  const redact = redactorFor(ctx.terms);
  const out: Violation[] = [];
  const check = (file: string, path: string, id: string | undefined) => {
    if (id === undefined) return;
    if (!Object.hasOwn(facts, id)) {
      out.push({
        rule: "G4",
        level: "fail",
        file,
        path: redact(path),
        detail: "unknown fact id",
      });
    }
  };
  // `confirm: true` marks a local draft. It fails in every env, referenced or not, so the pre-commit hook keeps it
  // out of history.
  for (const [id, fact] of Object.entries(facts) as [
    string,
    { confirm?: boolean },
  ][])
    if (fact.confirm === true)
      out.push({
        rule: "G4",
        level: "fail",
        file: "content/facts.ts",
        path: redact(`facts.${id}`),
        detail: "unconfirmed fact (confirm: true is never committed)",
      });
  const c = ctx.content;
  c.projects.forEach((p, i) => {
    const f = "content/projects.ts";
    p.outcomes.forEach((o, j) =>
      check(f, `projects[${i}].outcomes[${j}].fact`, o.fact),
    );
    check(f, `projects[${i}].chip`, p.chip);
    (p.diffs ?? []).forEach((d, j) =>
      (d.facts ?? []).forEach((id, k) =>
        check(f, `projects[${i}].diffs[${j}].facts[${k}]`, id),
      ),
    );
  });
  c.experience.forEach((e, i) =>
    ((e as { outcomes?: { fact: string }[] }).outcomes ?? []).forEach((o, j) =>
      check(
        "content/experience.ts",
        `experience[${i}].outcomes[${j}].fact`,
        o.fact,
      ),
    ),
  );
  c.achievements.forEach((a, i) =>
    check("content/achievements.ts", `achievements[${i}].fact`, a.fact),
  );
  c.education.forEach((e, i) =>
    check(
      "content/experience.ts",
      `education[${i}].score`,
      (e as { score?: string }).score,
    ),
  );
  return out;
};
