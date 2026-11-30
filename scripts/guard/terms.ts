import type { Terms } from "./types.ts";

// Dash and hyphen code points fold to "-" via the Unicode Pd category, plus the minus sign.
const DASHES = /[\p{Pd}−]/gu;
// Soft hyphen and zero-width characters are invisible, so they are deleted.
const INVISIBLE = /[­​-‍⁠﻿]/g;

/** NFKC, lowercase, invisible characters removed, every dash folded to "-", whitespace runs collapsed. */
export function normalize(text: string): string {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(INVISIBLE, "")
    .replace(DASHES, "-")
    .replace(/\s+/g, " ");
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

interface Compiled {
  canonical: string;
  re: RegExp;
}

function compile(terms: string[]): Compiled[] {
  return terms
    .map((term) => {
      const canonical = normalize(term).trim();
      const words = canonical.split(/[\s-]+/).filter(Boolean);
      if (words.length === 0) return null;
      // Words join across any run of whitespace or hyphens, or none: "dw-ix", "dw ix", "dwix".
      const sep = "[\\s-]*";
      const base = words.map(escapeRe).join(sep);
      const alts = [base + "(?:s|es|d|ed|ing)?"];
      // a final e drops before "ing": "zorblate" becomes "zorblating"
      if (canonical.endsWith("e")) alts.push(base.slice(0, -1) + "ing");
      // consonant + y: "zorbly" becomes "zorblies" and "zorblied"
      if (/[^aeiou\s-]y$/.test(canonical))
        alts.push(base.slice(0, -1) + "(?:ies|ied)");
      return {
        canonical,
        re: new RegExp(`(?<![a-z0-9])(?:${alts.join("|")})(?![a-z0-9])`, "g"),
      };
    })
    .filter((c): c is Compiled => c !== null);
}

/** Returns a matcher that lists which canonical terms appear in a text. */
export function compileTerms(terms: string[]): (text: string) => string[] {
  const compiled = compile(terms);
  return (text: string) => {
    const n = normalize(text);
    return compiled
      .filter((c) => ((c.re.lastIndex = 0), c.re.test(n)))
      .map((c) => c.canonical);
  };
}

export type ReportMode = "mask" | "index";

/** "index" on GitHub Actions (cannot be switched off there, logs are public) or when GUARD_REPORT is "index". */
export function reportMode(
  env: Record<string, string | undefined>,
): ReportMode {
  return env.GITHUB_ACTIONS === "true" || env.GUARD_REPORT === "index"
    ? "index"
    : "mask";
}

let labels: Map<string, string> | null = null;

/** Index mode prints "S#k" (1-based position in its list, env order) instead of letters. Mask mode is the default. */
export function configureReport(mode: ReportMode, terms: Terms): void {
  if (mode === "mask") {
    labels = null;
    return;
  }
  labels = new Map();
  const lists: [string, string[]][] = [
    ["S", terms.scoped],
    ["E", terms.everywhere],
    ["M", terms.employer],
    ["P", terms.publicEverywhere],
    ["B", terms.buzzwords],
  ];
  for (const [letter, list] of lists)
    list.forEach((t, i) => {
      const key = normalize(t).trim();
      if (!labels!.has(key)) labels!.set(key, `${letter}#${i + 1}`);
    });
}

/** Terms of four characters or fewer become "••••"; longer ones keep their first and last letter. In index mode: the list label. */
export function mask(term: string): string {
  if (labels) return labels.get(normalize(term).trim()) ?? "?#";
  const chars = [...term];
  if (chars.length <= 4) return "••••";
  return chars[0] + "•".repeat(chars.length - 2) + chars[chars.length - 1];
}

/** Returns a function that replaces every phrase hit with a space. Untouched when there is no hit, otherwise normalized. */
export function compileBlanker(phrases: string[]): (text: string) => string {
  const compiled = compile(phrases);
  return (text: string) => {
    if (compiled.length === 0) return text;
    let n = normalize(text);
    let hit = false;
    for (const c of compiled) {
      n = n.replace(c.re, () => ((hit = true), " "));
    }
    return hit ? n : text;
  };
}

/** Returns a function that masks every hit in a text. Untouched when there is no hit, otherwise normalized. */
export function compileRedactor(terms: string[]): (text: string) => string {
  const compiled = compile(terms);
  return (text: string) => {
    let n = normalize(text);
    let hit = false;
    for (const c of compiled) {
      n = n.replace(c.re, () => ((hit = true), mask(c.canonical)));
    }
    return hit ? n : text;
  };
}
