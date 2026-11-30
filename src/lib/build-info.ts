// Title-block data and the site's origin, read from the build environment. Pure: callers pass `process.env`.

/** This site's public repository. The guard keeps its own copy (links.allow.ts); a test keeps the two equal. */
export const SITE_REPO = "https://github.com/mayank99deo/mayank-portfolio-gh";

type Env = Record<string, string | undefined>;

export function siteEnv(env: Env): "production" | "preview" | "development" {
  const v = env.VERCEL_ENV;
  return v === "production" || v === "preview" ? v : "development";
}

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const IST_OFFSET_MS = 330 * 60 * 1000; // UTC+5:30, no daylight saving

/**
 * The deploy's revision and build date. A real commit SHA gives its first 7 characters and a link to the commit;
 * anything else (local builds, CI outside Vercel) shows "local" with no link, so no placeholder SHA ever ships. The
 * date is the calendar day in India, "1 Dec 2026", whatever zone the build machine runs in.
 */
export function buildInfo(
  env: Env,
  now: Date,
): { shortSha: string; commitUrl?: string; date: string; year: string } {
  const ist = new Date(now.getTime() + IST_OFFSET_MS);
  const year = String(ist.getUTCFullYear());
  const date = `${ist.getUTCDate()} ${MONTHS[ist.getUTCMonth()]} ${year}`;
  const sha = (env.VERCEL_GIT_COMMIT_SHA ?? "").toLowerCase();
  if (!/^[0-9a-f]{7,40}$/.test(sha)) return { shortSha: "local", date, year };
  return {
    shortSha: sha.slice(0, 7),
    commitUrl: `${SITE_REPO}/commit/${sha}`,
    date,
    year,
  };
}

/**
 * The absolute origin for metadata: the configured URL, else the production domain. Undefined elsewhere (local and CI
 * builds), where Next's own default, localhost on the serving port, applies.
 */
export function siteOrigin(env: Env): string | undefined {
  if (env.NEXT_PUBLIC_SITE_URL) return env.NEXT_PUBLIC_SITE_URL;
  if (env.VERCEL_PROJECT_PRODUCTION_URL)
    return `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return undefined;
}
