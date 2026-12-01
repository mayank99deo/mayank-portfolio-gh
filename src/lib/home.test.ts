import { test } from "node:test";
import assert from "node:assert/strict";
import { ledgerRows, reelCards, splitEmphasis } from "./home.ts";
import { copy } from "../../content/site.ts";
import { facts } from "../../content/facts.ts";
import type { NumberRow } from "../../content/schema.ts";

test("ledger rows keep the fact prefix and the order", () => {
  const rows = ledgerRows();
  assert.equal(rows.length, copy.numbers.length);
  for (const [i, r] of copy.numbers.entries()) {
    const value = facts[r.fact].value;
    const row = rows[i];
    // R7: the big number is the whole fact value unless the content shortens it, and then only to a prefix of it.
    if (r.big === undefined)
      assert.equal(row.big, value, `row ${i} (${r.fact})`);
    else {
      assert.equal(row.big, r.big, `row ${i} (${r.fact})`);
      assert.ok(value.startsWith(row.big), `row ${i}: ${row.big} vs ${value}`);
    }
    assert.equal(row.text, r.text);
    assert.equal(row.href, r.href);
    assert.equal(row.link, r.link);
  }
  // Vedantu first, the 40–50 prefix in the middle, the quiet KnowAi row last and alone.
  assert.deepEqual(
    rows.map((r) => r.big),
    [
      "₹1 Crore+",
      "₹50 lakhs+",
      "20,000+",
      "800+",
      "40–50",
      "₹8L → ₹22L",
      "100K+",
    ],
  );
  assert.deepEqual(
    rows.map((r) => r.quiet),
    [false, false, false, false, false, false, true],
  );
});

test("a quiet row is moved last, and a big number that is not its fact's prefix is refused", () => {
  const row = (fact: NumberRow["fact"], quiet?: boolean): NumberRow => ({
    fact,
    text: `about ${fact}`,
    href: "/work",
    link: "Work",
    ...(quiet ? { quiet } : {}),
  });
  assert.deepEqual(
    ledgerRows([row("knowai", true), row("ks-users"), row("ved-users")]).map(
      (r) => r.big,
    ),
    ["800+", "20,000+", "100K+"],
  );
  assert.throws(
    () => ledgerRows([{ ...row("pin-hours"), big: "45" }]),
    /pin-hours/,
  );
  assert.equal(
    ledgerRows([{ ...row("pin-hours"), big: "40–50" }])[0].big,
    "40–50",
  );
});

test("splitEmphasis needs exactly one marked word", () => {
  assert.deepEqual(splitEmphasis("Build an app with *AI*, step by step"), {
    before: "Build an app with ",
    em: "AI",
    after: ", step by step",
  });
  assert.deepEqual(splitEmphasis("*Plain* start"), {
    before: "",
    em: "Plain",
    after: " start",
  });
  assert.deepEqual(splitEmphasis("the digital *me*"), {
    before: "the digital ",
    em: "me",
    after: "",
  });
  for (const bad of [
    "no marks at all",
    "two *marked* *words*",
    "an *unclosed mark",
    "an empty ** mark",
    "a *marked phrase* of two words",
    "a * spaced* mark",
  ])
    assert.throws(() => splitEmphasis(bad), /exactly one/, bad);
});

test("reel cards name their channel, split the caption and end on the Digital Mayank tile", () => {
  const cards = reelCards();
  assert.deepEqual(
    cards.map((c) => [c.slug, c.name, c.em, c.href, c.dm]),
    [
      ["knowai", "KnowAi", "AI", "/creator#knowai", false],
      ["trading-kar", "trading_kar", "plain", "/creator#trading-kar", false],
      ["football", "Football channel", "still", "/creator#football", false],
      [
        "digital-mayank",
        "Digital Mayank",
        "me",
        "/creator#digital-mayank",
        true,
      ],
    ],
  );
  // Nothing of the caption is lost around the marked word.
  for (const [i, c] of cards.entries())
    assert.equal(`${c.before}*${c.em}*${c.after}`, copy.reels[i].caption);
});
