// Title-block Title and Sheet no. for each page: nav order, out of the number of pages. The 404 is sheet "404".
import { PAGES, pageFor } from "./routes.ts";
import type { PageKey } from "./routes.ts";

export type SheetKey = PageKey | "not-found";

export function sheetFor(key: SheetKey): { title: string; no: string } {
  if (key === "not-found") return { title: "Page not found", no: "404" };
  const i = PAGES.findIndex((p) => p.key === key);
  return { title: pageFor(key).title, no: `${i + 1} of ${PAGES.length}` };
}
