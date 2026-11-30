import { test } from "node:test";
import assert from "node:assert/strict";
import { g6 } from "./g6-dates.ts";
import {
  makeBundle,
  makeCtx,
  makeExperience,
  makeProject,
} from "../fixtures/bundle.ts";
import type { Project } from "../../../content/schema.ts";

function pastVenture(end: string | undefined) {
  const dates = (
    end === undefined ? { start: "2024" } : { start: "2024", end }
  ) as NonNullable<Project["dates"]>;
  return makeCtx({
    content: makeBundle({
      projects: [makeProject({ framing: "past-venture", dates })],
    }),
  });
}

test("g6 rejects past spans reaching 2026-07", () => {
  for (const end of ["2026", "present", "2026-07", undefined])
    assert.equal(g6(pastVenture(end)).length, 1, String(end));
  assert.deepEqual(g6(pastVenture("2026-06")), []);
});

test("g6 applies to past-role experience too", () => {
  const ctx = makeCtx({
    content: makeBundle({
      experience: [
        makeExperience({ dates: { start: "2024", end: "present" } }),
      ],
    }),
  });
  assert.equal(g6(ctx).length, 1);
});

test("g6 rejects malformed When strings", () => {
  const ctx = makeCtx({
    content: makeBundle({
      projects: [makeProject({ dates: { start: "May 2024" as never } })],
    }),
  });
  assert.equal(g6(ctx).length, 1);
});

test("g6 ties readme to the case-study file", () => {
  const withFlag = makeProject({ readme: true });
  assert.equal(
    g6(makeCtx({ content: makeBundle({ projects: [withFlag] }) })).length,
    1,
  );
  assert.deepEqual(
    g6(
      makeCtx({
        content: makeBundle({ projects: [withFlag] }),
        mdx: { demo: "x" },
      }),
    ),
    [],
  );
  assert.equal(
    g6(
      makeCtx({
        content: makeBundle({ projects: [makeProject()] }),
        mdx: { demo: "x" },
      }),
    ).length,
    1,
  );
});
