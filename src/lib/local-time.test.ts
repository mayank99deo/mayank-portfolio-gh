import { test } from "node:test";
import assert from "node:assert/strict";
import { indiaTime } from "./local-time.ts";

test("indiaTime formats IST in lower case", () => {
  // 17:34 UTC is 23:04 in India (UTC+5:30, no daylight saving).
  assert.equal(indiaTime(new Date("2026-11-30T17:34:00Z")), "11:04 pm in India");
  assert.equal(indiaTime(new Date("2026-11-30T21:35:00Z")), "3:05 am in India");
  assert.equal(indiaTime(new Date("2026-11-30T06:30:00Z")), "12:00 pm in India");
  assert.equal(indiaTime(new Date("2026-11-30T18:30:00Z")), "12:00 am in India");
});

test("indiaTime uses plain spaces and no dots, whatever the engine emits", () => {
  const out = indiaTime(new Date("2026-06-01T09:00:00Z"));
  assert.match(out, /^\d{1,2}:\d{2} (am|pm) in India$/);
  assert.ok(!/[  .]/.test(out), "no narrow no-break space, no-break space or dot");
});
