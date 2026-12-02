import { test } from "node:test";
import assert from "node:assert/strict";
import { boardColumns } from "./board.ts";
import { getProject } from "./content.ts";
import { now } from "../../content/now.ts";

test("every board card for a project with a disclaimer carries it", () => {
  const cards = boardColumns().flatMap((c) => c.items);
  assert.equal(cards.length, now.items.length);
  let carried = 0;
  for (const item of now.items) {
    const card = cards.find((c) => c.title === item.title);
    assert.ok(card, item.title);
    const want = item.project
      ? getProject(item.project)?.disclaimer
      : undefined;
    assert.equal(card.disclaimer, want, item.title);
    if (want) carried++;
  }
  // the trading pipeline is on the board, and its card says so
  assert.ok(carried > 0);
  const groww = cards.find((c) => c.href === "/work/groww-autotrader");
  assert.match(groww?.disclaimer ?? "", /Not financial advice/);
});
