import { collectText } from "../text.ts";
import { compileRedactor, compileTerms, mask } from "../terms.ts";
import type { RuleId, Terms, Violation } from "../types.ts";

export interface Source {
  file: string;
  root: string;
  value: unknown;
}

export const CONTENT_FILE: Record<string, string> = {
  profile: "content/site.ts",
  copy: "content/site.ts",
  projects: "content/projects.ts",
  experience: "content/experience.ts",
  education: "content/experience.ts",
  achievements: "content/achievements.ts",
  channels: "content/creator.ts",
  reels: "content/creator.ts",
  now: "content/now.ts",
  timeline: "content/timeline.ts",
  tour: "content/tour.ts",
  pages: "content/pages.ts",
  skills: "content/skills.ts",
  facts: "content/facts.ts",
};

/** Every private list, for masking terms that leak through file names, slugs or object keys. */
export function redactorFor(terms: Terms): (text: string) => string {
  return compileRedactor([
    ...terms.publicEverywhere,
    ...terms.scoped,
    ...terms.everywhere,
    ...terms.employer,
  ]);
}

/** Scan every string in each source; one violation per field and matched term, all masked. */
export function scan(
  rule: RuleId,
  matchTerms: string[],
  sources: Source[],
  all: Terms,
): Violation[] {
  const match = compileTerms(matchTerms);
  const redact = redactorFor(all);
  const out: Violation[] = [];
  for (const s of sources) {
    for (const { path, text } of collectText(s.value, s.root)) {
      for (const hit of match(text)) {
        out.push({
          rule,
          level: "fail",
          file: redact(s.file),
          path: redact(path),
          detail: mask(hit),
        });
      }
    }
  }
  return out;
}
