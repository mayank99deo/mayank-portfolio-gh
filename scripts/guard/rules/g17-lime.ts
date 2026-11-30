import { redactorFor } from "./scan.ts";
import type { SourceContext, SourceRule, Violation } from "../types.ts";

// Lime belongs to the avatar disc, face crops and the Digital Mayank tile. Hex lives only in the token file; the
// tokens and their utilities are used only in the token, avatar and reel stylesheets.
export const LIME_HEX = ["b5d556", "d9ff6e", "c9f26b", "b7f34a"];
export const TOKEN_FILE = "src/styles/tokens.css";
export const LIME_FILES = [
  TOKEN_FILE,
  "src/styles/avatar.css",
  "src/styles/reels.css",
];

const HEX = new RegExp(`(?:#|%23)(?:${LIME_HEX.join("|")})(?![0-9a-f])`, "i");
const TOKEN = /--color-(?:wall|hot)(?![\w-])/;
// Narrowed to Tailwind utility prefixes so ordinary words ("fire-wall", "piping-hot") never trip it.
const UTILITY =
  /\b(?:bg|text|border|fill|stroke|ring|outline|from|to|via|shadow|decoration|accent|caret)-(?:wall|hot)\b/;

export const g17: SourceRule = (ctx: SourceContext): Violation[] => {
  const redact = redactorFor(ctx.terms);
  const out: Violation[] = [];
  for (const t of ctx.repoTexts) {
    if (!t.path.startsWith("src/")) continue;
    const add = (detail: string) =>
      out.push({
        rule: "G17",
        level: "fail",
        file: redact(t.path),
        path: "(file)",
        detail,
      });
    if (t.path !== TOKEN_FILE && HEX.test(t.text))
      add("lime hex outside the token file");
    if (
      !LIME_FILES.includes(t.path) &&
      (TOKEN.test(t.text) || UTILITY.test(t.text))
    )
      add("lime token outside the avatar and reel files");
  }
  return out;
};
