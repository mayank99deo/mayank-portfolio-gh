import { redactorFor } from "./scan.ts";
import { approvedPhones } from "../identifiers.allow.ts";
import type { DistContext, DistRule, Violation } from "../types.ts";

const ALLOWED = new Set(["@context", "@type", "name", "url", "sameAs"]);
const BLOCK =
  /<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;

function isPerson(o: unknown): o is Record<string, unknown> {
  if (!o || typeof o !== "object" || Array.isArray(o)) return false;
  const t = (o as Record<string, unknown>)["@type"];
  return t === "Person" || (Array.isArray(t) && t.includes("Person"));
}

/** Every object at any depth (top level, @graph, nested values such as a WebSite's author). */
function objects(v: unknown): Record<string, unknown>[] {
  if (Array.isArray(v)) return v.flatMap(objects);
  if (!v || typeof v !== "object") return [];
  const o = v as Record<string, unknown>;
  return [o, ...Object.values(o).flatMap(objects)];
}

/** Every string at any depth. */
function strings(v: unknown): string[] {
  if (typeof v === "string") return [v];
  if (Array.isArray(v)) return v.flatMap(strings);
  if (v && typeof v === "object") return Object.values(v).flatMap(strings);
  return [];
}

/** A tel: value, or the published number in any format: JSON-LD never carries a telephone, even the approved one. */
function hasPhone(s: string): boolean {
  if (/^\s*tel:/i.test(s)) return true;
  const digits = s.replace(/[^0-9]/g, "");
  return approvedPhones.some((p) => digits.includes(p));
}

export const g10: DistRule = (ctx: DistContext): Violation[] => {
  const redact = redactorFor(ctx.terms);
  const out: Violation[] = [];
  for (const p of ctx.pages) {
    const file = redact(`page ${p.route}`);
    const fail = (path: string, detail: string) =>
      out.push({ rule: "G10", level: "fail", file, path, detail });
    for (const m of p.html.matchAll(BLOCK)) {
      let data: unknown;
      try {
        data = JSON.parse(m[1]);
      } catch {
        fail("ld+json", "invalid JSON-LD");
        continue;
      }
      for (const o of objects(data)) {
        if (isPerson(o))
          for (const key of Object.keys(o))
            if (!ALLOWED.has(key))
              fail("ld+json Person", `key not allowed: ${redact(key)}`);
        if (!isPerson(o) && Object.hasOwn(o, "telephone"))
          fail("ld+json", "telephone is not allowed in JSON-LD");
      }
      if (strings(data).some(hasPhone))
        fail("ld+json", "a phone number is not allowed in JSON-LD");
    }
  }
  return out;
};
