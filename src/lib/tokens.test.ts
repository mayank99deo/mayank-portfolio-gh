import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync(
  new URL("../styles/tokens.css", import.meta.url),
  "utf8",
);

// Design v3 §5.1, copied by hand: the design notes are private and not in the repo, the hook's export or CI. Hexes are
// written without "#" so the lime pair can sit in this file without tripping the lime guard (G17); change both
// together. Keys are the token names after "--color-".
const V3: Record<string, string> = {
  desk: "17120E",
  "desk-deep": "100C09",
  plate: "1F1914",
  "plate-raised": "28211B",
  rule: "3A3129",
  "rule-soft": "2A231D",
  "rule-strong": "887C6D",
  text: "F4EEE4",
  "text-muted": "B5AA9A",
  "text-subtle": "9C9080",
  sheet: "EFEADC",
  "sheet-ink": "1B1A17",
  "sheet-muted": "5B5549",
  notebook: "F5F2EA",
  "nb-rule": "A7B8D6",
  ink: "141416",
  paper: "FBFAF4",
  redline: "B42D1C",
  coral: "FF8A7A",
  ballpoint: "2A3C9C",
  rail: "F3C02E",
  kraft: "B98C5E",
  "kraft-edge": "8A6640",
  copper: "6A4E33",
  steel: "8F8576",
  "steel-dark": "5A5146",
  pad: "8F7A62",
  wall: "B5D556",
  hot: "D9FF6E",
  pencil: "EFCFBB",
  r0: "2A221B",
  r1: "633D22",
  r2: "CC4430",
  r3: "F08530",
  r4: "F3C02E",
  "t-build": "F2A33A",
  "t-automate": "7DADF0",
  "t-create": "F48CB6",
  "t-analyse": "5CCFBE",
};

/** `--color-<name>: #hex` declarations inside the `@theme` block. */
function themeColours(text: string): Map<string, string> {
  const block = /@theme\s*\{([\s\S]*?)\n\}/.exec(text)?.[1] ?? "";
  const out = new Map<string, string>();
  for (const m of block.matchAll(
    /--color-([a-z0-9-]+)\s*:\s*#([0-9a-f]{6})\s*;/gi,
  ))
    out.set(m[1], m[2].toUpperCase());
  return out;
}

test("tokens match design v3", () => {
  const got = themeColours(css);
  for (const [name, hex] of Object.entries(V3))
    assert.equal(got.get(name), hex, name);
  // Nothing beyond the v3 palette: a new colour starts in the design, not here.
  assert.deepEqual(
    [...got.keys()].filter((k) => !(k in V3)),
    [],
  );
});

test("tokens define the three faces and the motion set", () => {
  for (const name of ["text", "display", "hand", "code"])
    assert.match(css, new RegExp(`--font-${name}\\s*:`), name);
  const motion: Record<string, string> = {
    "dur-1": "120ms",
    "dur-2": "200ms",
    "dur-3": "320ms",
    "dur-4": "640ms",
    "ease-out": "cubic-bezier(0.2,0.8,0.2,1)",
    "ease-in": "cubic-bezier(0.4,0,1,1)",
    "ease-move": "cubic-bezier(0.65,0,0.35,1)",
  };
  for (const [name, value] of Object.entries(motion)) {
    const m = new RegExp(`--${name}\\s*:\\s*([^;]+);`).exec(css);
    assert.equal(m?.[1].replace(/\s+/g, ""), value, name);
  }
  assert.match(css, /--ease-spring\s*:\s*linear\(/);
});
