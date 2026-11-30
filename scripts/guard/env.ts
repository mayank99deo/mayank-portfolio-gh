import { compileBlanker } from "./terms.ts";
import { publicEverywhere, buzzwords } from "./terms.public.ts";
import type { GuardEnv, Terms } from "./types.ts";

export class GuardConfigError extends Error {
  name = "GuardConfigError";
}

// A pasted list with quotes or line breaks would silently stop matching, so it is refused.
const BAD_CHAR = /["'`\u201C\u201D\u2018\u2019\r\n\u2028\u2029]/;

/** Comma-separated list; an entry with a quote or line break throws, naming the variable and entry number only. */
function parseList(name: string, raw: string | undefined): string[] {
  if (raw !== undefined && /[\r\n\u2028\u2029]/.test(raw))
    throw new GuardConfigError(`${name} contains a line break.`);
  const list = (raw ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  list.forEach((s, i) => {
    if (BAD_CHAR.test(s))
      throw new GuardConfigError(
        `${name} entry #${i + 1} contains a quote or line break.`,
      );
  });
  return list;
}

export function guardEnv(env: Record<string, string | undefined>): GuardEnv {
  const v = env.VERCEL_ENV;
  return v === "production" || v === "preview" ? v : "development";
}

/** Fails closed: a missing required list throws, it never yields an empty list silently. */
export function loadTerms(env: Record<string, string | undefined>): Terms {
  const allowMissing = env.GUARD_ALLOW_MISSING_TERMS === "1";
  const launch = env.GUARD_LAUNCH === "1" || env.VERCEL_ENV === "production";
  if (allowMissing && launch) {
    throw new GuardConfigError(
      "GUARD_ALLOW_MISSING_TERMS is not permitted in production or at launch.",
    );
  }

  const read = (name: string, required: boolean): string[] => {
    const list = parseList(name, env[name]);
    if (list.length === 0 && required && !allowMissing) {
      throw new GuardConfigError(
        launch
          ? `${name} is not set. Set it in the Vercel environment.`
          : `${name} is not set. Set it in .env.local or the Vercel environment (or GUARD_ALLOW_MISSING_TERMS=1 to skip on purpose).`,
      );
    }
    return list;
  };

  const scoped = read("GUARD_TERMS_SCOPED", true);
  const everywhere = read("GUARD_TERMS_EVERYWHERE", true);
  const employer = read("GUARD_TERMS_EMPLOYER", launch);
  // Optional: without it, every scoped hit in code still fails (fail closed).
  const scopedCodeAllow = read("GUARD_SCOPED_CODE_ALLOW", false);
  // An allow phrase must add context around a term; a bare term would switch that term off.
  const blankTerms = compileBlanker([...scoped, ...everywhere, ...employer]);
  scopedCodeAllow.forEach((p, i) => {
    if (blankTerms(p).replace(/[\s-]/g, "") === "")
      throw new GuardConfigError(
        `GUARD_SCOPED_CODE_ALLOW entry #${i + 1} is only a listed term; add the surrounding words.`,
      );
  });

  return {
    publicEverywhere,
    buzzwords,
    scoped,
    everywhere,
    employer,
    scopedCodeAllow,
  };
}
