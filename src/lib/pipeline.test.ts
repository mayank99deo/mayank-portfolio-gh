import { test } from "node:test";
import assert from "node:assert/strict";
import { pipelineLayout } from "./pipeline.ts";

const job = (id: string, needs?: string[]) => ({
  id,
  name: id,
  steps: [],
  needs,
});

test("a chain lays out one job per column", () => {
  const l = pipelineLayout([job("a"), job("b", ["a"]), job("c", ["b"])]);
  assert.equal(l.cols, 3);
  assert.equal(l.rows, 1);
  assert.deepEqual(l.nodes, [
    { id: "a", col: 0, row: 0 },
    { id: "b", col: 1, row: 0 },
    { id: "c", col: 2, row: 0 },
  ]);
  assert.deepEqual(l.edges, [
    { from: "a", to: "b" },
    { from: "b", to: "c" },
  ]);
});

test("parallel jobs share a column in their given order", () => {
  const l = pipelineLayout([
    job("script"),
    job("storyboard", ["script"]),
    job("voice", ["storyboard"]),
    job("animate", ["storyboard"]),
    job("render", ["voice", "animate"]),
  ]);
  const at = (id: string) => l.nodes.find((n) => n.id === id);
  assert.deepEqual(at("voice"), { id: "voice", col: 2, row: 0 });
  assert.deepEqual(at("animate"), { id: "animate", col: 2, row: 1 });
  assert.deepEqual(at("render"), { id: "render", col: 3, row: 0 });
  assert.equal(l.rows, 2);
});

test("unknown needs and cycles throw", () => {
  assert.throws(() => pipelineLayout([job("a", ["ghost"])]), /unknown/);
  assert.throws(
    () => pipelineLayout([job("a", ["b"]), job("b", ["a"])]),
    /cycle/,
  );
});
