// Web Storage that never throws. Safari private mode, blocked site data and full quotas all throw, sometimes on the
// `localStorage` lookup itself, so the storage is fetched inside the try on every call.
import { STORE, STORE_AREA } from "./keys.ts";
import type { StoreKey } from "./keys.ts";

export interface SafeStore {
  get(k: string): string | null;
  set(k: string, v: string): void;
  del(k: string): void;
}

export function safeStore(get: () => Storage): SafeStore {
  return {
    get(k) {
      try {
        return get().getItem(k);
      } catch {
        return null;
      }
    },
    set(k, v) {
      try {
        get().setItem(k, v);
      } catch {
        /* storage unavailable: the value lives only as long as the page */
      }
    },
    del(k) {
      try {
        get().removeItem(k);
      } catch {
        /* nothing to remove */
      }
    },
  };
}

/** The safe store for one key, in the area `keys.ts` assigns it, plus the key itself. */
export function storeFor(key: StoreKey): { store: SafeStore; key: string } {
  const store = safeStore(() =>
    STORE_AREA[key] === "local" ? localStorage : sessionStorage,
  );
  return { store, key: STORE[key] };
}
