// "Did you mean …?" for the 404. Compares the requested path with each known route as a whole and by its last
// segment, so "/kisan" finds "/work/kisan-saathi" and "/wrok" finds "/work". It answers only when one route wins.

/** Levenshtein distance: single-character insertions, deletions and substitutions. */
export function editDistance(a: string, b: string): number {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++)
      row[j] = Math.min(
        prev[j] + 1,
        row[j - 1] + 1,
        prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    prev = row;
  }
  return prev[b.length];
}

/** Path without query, hash, encoding, case or outer slashes: "/Work/KnowAi/?x" gives "work/knowai". */
function normalise(path: string): string {
  let p = path.split(/[?#]/, 1)[0];
  try {
    p = decodeURIComponent(p);
  } catch {
    /* malformed escapes: compare the raw text */
  }
  return p.toLowerCase().replace(/^\/+|\/+$/g, "");
}

const lastSegment = (p: string) => p.slice(p.lastIndexOf("/") + 1);
// Short words allow fewer edits: two letters wrong in "wo" is a different word.
const budget = (s: string) => Math.min(2, Math.floor(s.length / 2));
const PREFIX_MIN = 3;

function only(routes: string[]): string | undefined {
  const set = new Set(routes);
  return set.size === 1 ? [...set][0] : undefined;
}

export function closestRoute(
  path: string,
  routes: string[],
): string | undefined {
  const typed = normalise(path);
  if (!typed) return undefined;
  const last = lastSegment(typed);
  const known = routes
    .map((route) => {
      const full = normalise(route);
      return { route, full, last: lastSegment(full) };
    })
    .filter((k) => k.full);

  // 1. The same page, or the same last segment under another folder.
  const same = known.filter((k) => k.full === typed || k.last === last);
  if (same.length) return only(same.map((k) => k.route));

  // 2. A unique completion of what was typed.
  const completes = known.filter(
    (k) =>
      (typed.length >= PREFIX_MIN && k.full.startsWith(typed)) ||
      (last.length >= PREFIX_MIN && k.last.startsWith(last)),
  );
  const completion = only(completes.map((k) => k.route));
  if (completion) return completion;

  // 3. The single nearest route within a few typos.
  let best = Infinity;
  let nearest: string[] = [];
  for (const k of known) {
    const whole = editDistance(typed, k.full);
    const tail = editDistance(last, k.last);
    const d = Math.min(
      whole <= budget(typed) ? whole : Infinity,
      tail <= budget(last) ? tail : Infinity,
    );
    if (d < best) [best, nearest] = [d, [k.route]];
    else if (d === best && d < Infinity) nearest.push(k.route);
  }
  return only(nearest);
}

/** The 404 prints the address back only when its raw (still percent-encoded) form is plain route-like text; anything
    else, such as encoded words, is not echoed, so nobody can put sentences on this domain through a bad link. */
export function echoablePath(rawPath: string): string | null {
  return /^\/[a-z0-9\-/]{1,40}$/.test(rawPath) ? rawPath : null;
}
