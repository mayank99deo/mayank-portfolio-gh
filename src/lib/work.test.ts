import { test } from "node:test";
import assert from "node:assert/strict";
import { workList } from "./work.ts";
import { boardColumns } from "./board.ts";
import { getFeatured, workCount } from "./content.ts";
import { now } from "../../content/now.ts";
import { typeOf } from "./work-filter.ts";

test("the grid leads with the six pinned, and the archive shelf holds the small builds", () => {
  const { grid, archive } = workList();
  const featured = getFeatured().map((p) => p.slug);
  assert.equal(featured.length, 6);
  assert.deepEqual(
    grid.slice(0, 6).map((c) => c.slug),
    featured,
  );
  assert.deepEqual(
    archive.map((c) => c.slug),
    ["trumpyard", "stockd", "water-level-monitor", "dd-robocon-2024"],
  );
  assert.equal(grid.length + archive.length, workCount());
});

test("every work card carries its type and tracks; the trading card carries its note", () => {
  const { grid, archive } = workList();
  for (const c of [...grid, ...archive]) {
    assert.ok(c.group);
    assert.ok(c.tracks.length > 0, c.slug);
  }
  const g = grid.find((c) => c.slug === "groww-autotrader");
  assert.ok(g?.note && /not financial advice/i.test(g.note));
  assert.equal(
    grid.find((c) => c.slug === "kisan-saathi")?.group,
    typeOf("past-venture"),
  );
});

test("the board reads To do, In progress, Done and places every item once", () => {
  const cols = boardColumns();
  assert.deepEqual(
    cols.map((c) => c.key),
    ["up-next", "in-progress", "shipped"],
  );
  assert.equal(
    cols.reduce((n, c) => n + c.items.length, 0),
    now.items.length,
  );
});

test("board cards link to their project and date in day precision", () => {
  const done = boardColumns().find((c) => c.key === "shipped")!;
  const k = done.items.find((i) => i.title === "KnowAi launch");
  assert.equal(k?.since, "1 Nov 2026");
  assert.equal(k?.href, "/work/knowai");
});
