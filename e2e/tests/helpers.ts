import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import AxeBuilder from "@axe-core/playwright";
import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";
import { projects } from "../../content/projects.ts";

// Routes that must return 404 until their page file exists. Derived from the app folder, so adding a page is enough:
// nothing edits this list by hand. Project slugs come from /content so the list cannot drift from it.
const TOP_LEVEL_SLUGS = (
  projects as readonly { slug: string; parent?: string; draft?: boolean }[]
)
  .filter((p) => !p.parent && !p.draft)
  .map((p) => p.slug);

const APP = fileURLToPath(new URL("../../src/app/", import.meta.url));
const hasPage = (route: string) => existsSync(join(APP, route, "page.tsx"));

export const PENDING: string[] = [
  ...["work", "creator", "now", "about", "resume", "contact"]
    .filter((route) => !hasPage(route))
    .map((route) => `/${route}`),
  ...(hasPage(join("work", "[slug]"))
    ? []
    : TOP_LEVEL_SLUGS.map((slug) => `/work/${slug}`)),
];

/** No page-level horizontal scroll at each width. */
export async function noOverflow(page: Page, widths: number[]): Promise<void> {
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    const [scroll, inner] = await page.evaluate(() => [
      document.documentElement.scrollWidth,
      window.innerWidth,
    ]);
    expect(scroll, `scrollWidth at ${width}px`).toBeLessThanOrEqual(inner);
  }
}

/** WCAG 2.1 A and AA through axe, optionally inside one selector. */
export async function axeClean(page: Page, selector?: string): Promise<void> {
  let builder = new AxeBuilder({ page }).withTags([
    "wcag2a",
    "wcag2aa",
    "wcag21a",
    "wcag21aa",
  ]);
  if (selector) builder = builder.include(selector);
  const { violations } = await builder.analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.length} node(s)`)).toEqual(
    [],
  );
}

/** Collects console errors and uncaught page errors. The failed-resource line for a 404 document itself is ignored. */
export function collectConsoleErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    const own404 =
      msg.text().startsWith("Failed to load resource") &&
      msg.location().url === page.url();
    if (!own404) errors.push(msg.text());
  });
  page.on("pageerror", (err) => errors.push(err.message));
  return errors;
}

type ShiftWindow = Window & { __cls?: number };

/**
 * Starts counting layout shifts in every document this page loads. Call it BEFORE the first goto: Chromium delivers
 * layout-shift entries only through a PerformanceObserver, and getEntriesByType never returns them.
 */
export async function watchShift(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const w = window as ShiftWindow;
    w.__cls = 0;
    try {
      new PerformanceObserver((list) => {
        for (const e of list.getEntries() as unknown as {
          value: number;
          hadRecentInput: boolean;
        }[])
          if (!e.hadRecentInput) w.__cls = (w.__cls ?? 0) + e.value;
      }).observe({ type: "layout-shift", buffered: true });
    } catch {
      // an engine without layout-shift entries: no sum at all, so layoutShift() fails instead of reading a clean 0
      delete w.__cls;
    }
  });
}

/**
 * Sum of layout shifts since the document began. Waits a frame and 100 ms for late entries. Throws when there is no
 * sum to read (watchShift was not called before the first goto, or the engine has no layout-shift entries), so a
 * missing observer can never pass as "no shift".
 */
export async function layoutShift(page: Page): Promise<number> {
  const cls = await page.evaluate(async () => {
    await new Promise((r) => requestAnimationFrame(() => r(null)));
    await new Promise((r) => setTimeout(r, 100));
    const sum = (window as ShiftWindow).__cls;
    return typeof sum === "number" ? sum : null;
  });
  if (cls === null)
    throw new Error(
      "layoutShift: no layout-shift sum on this page; call watchShift(page) before the first goto",
    );
  return cls;
}
