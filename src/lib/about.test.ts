import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { aboutPage } from "./about.ts";
import { achievements } from "../../content/achievements.ts";

/** Width and height from a WebP header (VP8, VP8L or VP8X). */
function webpSize(file: string): { w: number; h: number } {
  const b = readFileSync(file);
  assert.equal(b.toString("ascii", 0, 4), "RIFF");
  assert.equal(b.toString("ascii", 8, 12), "WEBP");
  const kind = b.toString("ascii", 12, 16);
  if (kind === "VP8X") return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
  if (kind === "VP8L") {
    const bits = b.readUInt32LE(21);
    return { w: (bits & 0x3fff) + 1, h: ((bits >> 14) & 0x3fff) + 1 };
  }
  assert.equal(kind, "VP8 ");
  return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
}

const certs = achievements.flatMap((a) => a.certificates ?? []);

test("certificate files exist, stay small and match their declared size", () => {
  assert.equal(certs.length, 4);
  for (const c of certs) {
    const file = `public${c.src}`;
    assert.ok(existsSync(file), file);
    assert.ok(statSync(file).size <= 200 * 1024, `${file} is over 200 KB`);
    const { w, h } = webpSize(file);
    assert.deepEqual([w, h], [c.width, c.height], file);
    assert.equal(Math.max(w, h), 1600);
    assert.ok(w > h, "landscape");
  }
});

test("certificates belong to the two school-era achievements and say what happened", () => {
  const by = (id: string) => achievements.find((a) => a.id === id)?.certificates ?? [];
  assert.equal(by("ncsc-2015").length, 3);
  assert.equal(by("physics-exhibition").length, 1);
  assert.equal(achievements.filter((a) => a.certificates).length, 2);
  for (const c of certs) {
    for (const t of [c.alt, c.caption]) {
      assert.ok(!/\b(won|win|winner|champion)\b/i.test(t), t);
      assert.ok(!/\bhis\b/i.test(t), t);
    }
  }
});

test("about chapters get their station boards and project links", () => {
  const { chapters } = aboutPage();
  assert.equal(chapters.length, 7);
  const board = (id: string) => chapters.find((c) => c.id === id)?.station?.en;
  assert.equal(board("village"), "Deoghar");
  assert.equal(board("shop-floor"), "Mesra");
  assert.equal(board("through-line"), "Bangalore");
  assert.equal(chapters.filter((c) => c.station).length, 3);
  const farmers = chapters.find((c) => c.id === "farmers");
  assert.equal(farmers?.link?.href, "/work/kisan-saathi");
  assert.ok(farmers?.link?.title);
});

test("education reads B.Tech at BIT Mesra with CGPA 7.12 and nothing else", () => {
  assert.deepEqual(aboutPage().education, [
    {
      programme: "B.Tech, Electrical & Electronics Engineering",
      institution: "BIT Mesra",
      years: "2022 – 2026",
      score: "CGPA 7.12",
    },
  ]);
});

test("achievements keep their fact values", () => {
  const a = aboutPage().achievements;
  assert.equal(a.length, 8);
  const v = (id: string) => a.find((x) => x.id === id)?.value;
  for (const id of ["top-scorer", "jee-scholarship", "coding", "knowai-launch"]) assert.ok(v(id), id);
  assert.equal(v("robocon"), undefined);
});
