// The "Write to me" draft: what a visitor typed on Home, carried to /contact for one visit (STORE_AREA puts it in
// sessionStorage). It never goes into a URL. The store is the never-throwing one from storage.ts, so blocked storage
// only means the draft is not carried over.
import { STORE } from "./keys.ts";
import type { SafeStore } from "./storage.ts";

/** Keeps the trimmed text; an empty draft removes the key. */
export function saveDraft(store: SafeStore, text: string): void {
  const t = text.trim();
  if (t) store.set(STORE.draft, t);
  else store.del(STORE.draft);
}

/** The saved draft, or "" when there is none or storage is unavailable. */
export function readDraft(store: SafeStore): string {
  return store.get(STORE.draft) ?? "";
}
