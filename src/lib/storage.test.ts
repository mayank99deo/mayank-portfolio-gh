import { test } from "node:test";
import assert from "node:assert/strict";
import { safeStore, storeFor } from "./storage.ts";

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

test("safeStore reads, writes and deletes through the storage it is given", () => {
  const m = memory();
  const s = safeStore(() => m);
  assert.equal(s.get("banner"), null);
  s.set("banner", "off");
  assert.equal(s.get("banner"), "off");
  s.del("banner");
  assert.equal(s.get("banner"), null);
});

test("safeStore keeps working when the storage getter or its methods throw", () => {
  const blocked = safeStore(() => {
    throw new Error("SecurityError");
  });
  assert.doesNotThrow(() => blocked.set("k", "v"));
  assert.doesNotThrow(() => blocked.del("k"));
  assert.equal(blocked.get("k"), null);

  const full = memory();
  full.setItem = () => {
    throw new Error("QuotaExceededError");
  };
  const s = safeStore(() => full);
  assert.doesNotThrow(() => s.set("k", "v"));
  assert.equal(s.get("k"), null);
});

test("safeStore asks for the storage on every call, so a late failure is still caught", () => {
  let calls = 0;
  const s = safeStore(() => {
    calls++;
    return memory();
  });
  s.get("a");
  s.set("a", "1");
  assert.equal(calls, 2);
});

test("storeFor picks the area keys.ts assigns and degrades when it is missing", () => {
  const g = globalThis as { localStorage?: Storage; sessionStorage?: Storage };
  const saved = [g.localStorage, g.sessionStorage];
  const local = memory();
  const session = memory();
  Object.defineProperty(g, "localStorage", {
    value: local,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(g, "sessionStorage", {
    value: session,
    configurable: true,
    writable: true,
  });
  try {
    const banner = storeFor("banner");
    banner.store.set(banner.key, "off");
    assert.equal(local.getItem("banner"), "off");
    const draft = storeFor("draft");
    draft.store.set(draft.key, "Hi");
    assert.equal(session.getItem("contact:draft"), "Hi");
    assert.equal(local.getItem("contact:draft"), null);
  } finally {
    Object.defineProperty(g, "localStorage", {
      value: saved[0],
      configurable: true,
      writable: true,
    });
    Object.defineProperty(g, "sessionStorage", {
      value: saved[1],
      configurable: true,
      writable: true,
    });
  }
  Object.defineProperty(g, "localStorage", {
    configurable: true,
    get() {
      throw new Error("SecurityError");
    },
  });
  try {
    const keys = storeFor("keys");
    assert.equal(keys.store.get(keys.key), null);
  } finally {
    Object.defineProperty(g, "localStorage", {
      value: saved[0],
      configurable: true,
      writable: true,
    });
  }
});
