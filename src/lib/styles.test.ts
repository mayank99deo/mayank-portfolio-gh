import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (name: string) =>
  readFileSync(new URL(`../styles/${name}`, import.meta.url), "utf8");

/** Selectors of every rule whose body sets the focus ring to ink. */
function inkRingSelectors(css: string): string[] {
  const out: string[] = [];
  const bare = css.replace(/\/\*[\s\S]*?\*\//g, "");
  for (const m of bare.matchAll(/([^{}]+)\{([^{}]*)\}/g))
    if (/outline(-color)?\s*:[^;]*--color-ink/.test(m[2]))
      out.push(...m[1].split(",").map((s) => s.trim()));
  return out;
}

test("focus rings: rail yellow on night, ink only inside paper surfaces", () => {
  const base = read("base.css");
  assert.match(
    base,
    /:focus-visible\s*\{[^}]*outline:\s*2px solid var\(--color-rail\)/,
  );
  const ink = inkRingSelectors(base);
  assert.ok(ink.length > 0, "the ink ring exists for paper surfaces");
  // An outline offset 2 px from a paper button sits on the night desk, where ink is about 1:1: yellow there.
  for (const sel of ink)
    assert.match(
      sel,
      /^\.(sheet|slip|ledger) /,
      `ink ring outside a paper surface: ${sel}`,
    );
});

test("the sign-off is armed by the head script, so the word never flashes before it types", () => {
  const css = read("signoff.css");
  assert.match(css, /html\[data-signoff="armed"\]/);
  assert.doesNotMatch(css, /\.signoff\.armed/);
  // Each letter starts hidden through its delay, then shows: fill mode both, from opacity 0.
  assert.match(css, /mk-type[^;]*\bboth\b/);
  assert.match(css, /@keyframes mk-type\s*\{\s*from\s*\{\s*opacity:\s*0/);
});

test("the sheet's CSS can show every one-liner the head script may pick", async () => {
  const { copy } = await import("../../content/site.ts");
  const css = read("sheet.css");
  const n = copy.heroB.quips.length;
  assert.ok(n > 0);
  for (let k = 0; k < n; k++)
    assert.match(
      css,
      new RegExp(String.raw`html\[data-quip="${k}"\] \.quips li:nth-child\(${k + 1}\)`),
      `no rule shows one-liner ${k}`,
    );
  // and the first one without JS
  assert.match(css, /html:not\(\[data-quip\]\) \.quips li:first-child/);
});

/** The first class of each selector's first compound (".work:has(…) .x" gives "work"), per rule, comments removed. */
function rootClasses(css: string): Set<string> {
  const out = new Set<string>();
  const bare = css.replace(/\/\*[\s\S]*?\*\//g, "");
  for (const m of bare.matchAll(/([^{};]+)\{/g))
    for (const sel of m[1].split(",")) {
      const first = sel.trim().split(/[\s>+~]+/)[0];
      const c = /\.([\w-]+)/.exec(first);
      if (c) out.add(c[1]);
    }
  return out;
}

test("each page's stylesheet owns its root classes (every stylesheet loads on every page)", () => {
  const pagesCss = [
    "work.css",
    "repo.css",
    "creator.css",
    "about.css",
    "now.css",
    "resume.css",
    "contact.css",
  ];
  const roots = new Map(pagesCss.map((f) => [f, rootClasses(read(f))]));
  for (const [a, ra] of roots)
    for (const [b, rb] of roots) {
      if (a >= b) continue;
      const both = [...ra].filter((c) => rb.has(c));
      assert.deepEqual(both, [], `${a} and ${b} both style .${both.join(", .")}`);
    }
});
