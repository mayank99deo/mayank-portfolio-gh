import AxeBuilder from "@axe-core/playwright";
import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";
import { projects } from "../../content/projects.ts";

// Routes that belong to later plans. They must return 404 until their plan lands; the page that adds one removes it
// here. Project slugs come from /content so the list cannot drift from it.
const TOP_LEVEL_SLUGS = (
  projects as readonly { slug: string; parent?: string; draft?: boolean }[]
)
  .filter((p) => !p.parent && !p.draft)
  .map((p) => p.slug);

export const PENDING: string[] = [
  "/work",
  "/creator",
  "/now",
  "/about",
  "/resume",
  "/contact",
  ...TOP_LEVEL_SLUGS.map((slug) => `/work/${slug}`),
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
      // an engine without layout-shift entries: the sum stays 0
    }
  });
}

/** Sum of layout shifts since the document began (needs watchShift first). Waits a frame and 100 ms for late entries. */
export async function layoutShift(page: Page): Promise<number> {
  return page.evaluate(async () => {
    await new Promise((r) => requestAnimationFrame(() => r(null)));
    await new Promise((r) => setTimeout(r, 100));
    return (window as ShiftWindow).__cls ?? 0;
  });
}
