import { collectText } from "../text.ts";
import { CONTENT_FILE, redactorFor } from "./scan.ts";
import type { SourceContext, SourceRule, Violation } from "../types.ts";

const NUM = String.raw`\d+(?:[.,]\d+)*(?:-\d+(?:[.,]\d+)*)?`;
// Longer forms first: the alternation must not settle on "lakh" inside "lakhs".
const WORDS =
  "crores|crore|cr|lakhs|lakh|percentile|percent|man-hours|users|leads|views|hours|minutes|minute|mins|min|days|day|employees|entries|problems|farmers";
const CLAIM = new RegExp(
  String.raw`(₹[ ]?)?(?<![\w.,])(${NUM})(?:(?:st|nd|rd|th)(?= percentile))?(?:[ ]?(${WORDS}|[KkMBLxX](?![A-Za-z])|[%+×])(?![A-Za-z])([%+×]*))?`,
  "gi",
);

const normNum = (n: string) => n.replace(/,/g, "");

/** Canonical unit, or null when the text after the number is not a claim unit. */
function unitOf(raw: string): string | null {
  if (raw.length === 1) {
    if ("%+×".includes(raw)) return raw;
    if (raw === "k" || raw === "K") return "K";
    if (raw === "x" || raw === "X") return "×";
    return raw === "M" || raw === "B" || raw === "L" ? raw : null;
  }
  const w = raw.toLowerCase();
  if (w === "cr" || w === "crore" || w === "crores") return "Cr";
  if (w === "lakh" || w === "lakhs") return "L";
  if (w === "min" || w === "mins" || w === "minute" || w === "minutes")
    return " min";
  if (w === "day" || w === "days") return " days";
  if (w === "percent") return "%";
  return ` ${w}`;
}

function claims(text: string): string[] {
  const src = text.replace(/[–—−]/g, "-");
  const out: string[] = [];
  for (const m of src.matchAll(CLAIM)) {
    const [, rupee, num, raw, trail] = m;
    const unit = raw ? unitOf(raw) : null;
    if (unit === null && !rupee) continue;
    out.push(
      `${rupee ? "₹" : ""}${normNum(num)}${unit ?? ""}${unit ? (trail ?? "") : ""}`,
    );
  }
  return out;
}

/** Normalised claim tokens in a string, e.g. "100k+ views" gives "100K+". */
export function claimTokens(text: string): string[] {
  return claims(text);
}

export const g5: SourceRule = (ctx: SourceContext): Violation[] => {
  const allowed = new Set<string>();
  const rupee = new Set<string>();
  for (const fact of Object.values(ctx.content.facts) as {
    value: string;
    label: string;
  }[]) {
    for (const t of [...claimTokens(fact.value), ...claimTokens(fact.label)]) {
      if (t.startsWith("₹")) rupee.add(t);
      allowed.add(t.replace("₹", ""));
    }
  }
  const redact = redactorFor(ctx.terms);
  const out: Violation[] = [];
  const check = (file: string, path: string, text: string) => {
    for (const token of claims(text)) {
      if (token.startsWith("₹") ? rupee.has(token) : allowed.has(token))
        continue;
      out.push({
        rule: "G5",
        level: "fail",
        file: redact(file),
        path: redact(path),
        detail: redact(token),
      });
    }
  };
  for (const [key, value] of Object.entries(ctx.content)) {
    if (key === "facts") continue;
    for (const { path, text } of collectText(value, key))
      check(CONTENT_FILE[key] ?? `content/${key}`, path, text);
  }
  for (const [slug, source] of Object.entries(ctx.mdx))
    check(`content/case-studies/${slug}.mdx`, "mdx", source);
  return out;
};
