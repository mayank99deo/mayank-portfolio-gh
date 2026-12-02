import { test } from "node:test";
import assert from "node:assert/strict";
import { activeSection } from "./spy.ts";

test("the active section is the last one whose top has passed the line", () => {
  const tops = [
    { id: "a", top: -300 },
    { id: "b", top: 40 },
    { id: "c", top: 900 },
  ];
  assert.equal(activeSection(tops, 96), "b");
  assert.equal(
    activeSection(
      [
        { id: "a", top: 200 },
        { id: "b", top: 500 },
      ],
      96,
    ),
    "a",
  );
  assert.equal(activeSection([], 96), undefined);
});
