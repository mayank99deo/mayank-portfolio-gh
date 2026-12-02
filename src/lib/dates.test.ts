import { test } from "node:test";
import assert from "node:assert/strict";
import { periodLabel, whenLabel } from "./dates.ts";

test("whenLabel reads day, month and year precision", () => {
  assert.equal(whenLabel("2026-11-01"), "1 Nov 2026");
  assert.equal(whenLabel("2025-08"), "Aug 2025");
  assert.equal(whenLabel("2024"), "2024");
});

test("periodLabel joins with an en dash and says present", () => {
  assert.equal(periodLabel("2025-08", "2025-10"), "Aug 2025 – Oct 2025");
  assert.equal(periodLabel("2026-07", "present"), "Jul 2026 – present");
  assert.equal(periodLabel("2026-04", "2026-04"), "Apr 2026");
  assert.equal(periodLabel("2022", "2026"), "2022 – 2026");
  assert.equal(periodLabel("2026-04"), "Apr 2026");
});
