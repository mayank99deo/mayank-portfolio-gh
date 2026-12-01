import { test } from "node:test";
import assert from "node:assert/strict";
import { readDraft, saveDraft } from "./draft.ts";
import { STORE, STORE_AREA } from "./keys.ts";
import { safeStore } from "./storage.ts";

function memory(): Storage {
  const m = new Map<string, string>();
  return {
    get length() {
      return m.size;
    },
    clear: () => m.clear(),
    key: (i: number) => [...m.keys()][i] ?? null,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  };
}

test("the draft is trimmed under its key, and an empty draft is deleted", () => {
  assert.equal(STORE_AREA.draft, "session", "a draft lasts one visit");
  const m = memory();
  const store = safeStore(() => m);
  assert.equal(readDraft(store), "");
  saveDraft(store, "  Hi Mayank,\n\nA question about Revit.\n  ");
  assert.equal(m.getItem(STORE.draft), "Hi Mayank,\n\nA question about Revit.");
  assert.equal(readDraft(store), "Hi Mayank,\n\nA question about Revit.");
  saveDraft(store, " \n\t ");
  assert.equal(m.getItem(STORE.draft), null);
  assert.equal(m.length, 0);
  assert.equal(readDraft(store), "");
});

test("draft helpers survive storage that throws", () => {
  // Safari private mode and blocked site data: the storage lookup itself throws.
  const blocked = safeStore(() => {
    throw new Error("SecurityError");
  });
  assert.doesNotThrow(() => saveDraft(blocked, "Hi Mayank,"));
  assert.doesNotThrow(() => saveDraft(blocked, ""));
  assert.equal(readDraft(blocked), "");

  // A full quota: every method throws, and nothing half-written is read back.
  const full = memory();
  for (const k of ["getItem", "setItem", "removeItem"] as const)
    full[k] = () => {
      throw new Error("QuotaExceededError");
    };
  const s = safeStore(() => full);
  assert.doesNotThrow(() => saveDraft(s, "Hi Mayank,"));
  assert.doesNotThrow(() => saveDraft(s, "   "));
  assert.equal(readDraft(s), "");
});
