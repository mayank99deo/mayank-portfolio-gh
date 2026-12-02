// Title-block Title and Sheet no. for each page: nav order, out of the number of pages. The 404 is sheet "404".
import { PAGES, pageFor } from "./routes.ts";
import type { PageKey } from "./routes.ts";

export type SheetKey = PageKey | "not-found";

export interface Sheet {
  title: string;
  no: string;
}

/** A repo page's sheet: titled by the repo's name, numbered 2.n after its order (design v3 §6.4). */
export function caseSheet(name: string, order: number): Sheet {
  return { title: name, no: `2.${order}` };
}

export function sheetFor(key: SheetKey): Sheet {
  if (key === "not-found") return { title: "Page not found", no: "404" };
  const i = PAGES.findIndex((p) => p.key === key);
  return { title: pageFor(key).title, no: `${i + 1} of ${PAGES.length}` };
}
