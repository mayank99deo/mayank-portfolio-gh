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
  expect(
    violations.map((v) => `${v.id}: ${v.nodes.length} node(s)`),
  ).toEqual([]);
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

/** Sum of buffered layout-shift entries that did not follow recent input. Call after the page has settled. */
export async function layoutShift(page: Page): Promise<number> {
  return page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        let sum = 0;
        const observer = new PerformanceObserver((list) => {
          for (const e of list.getEntries() as (PerformanceEntry & {
            value: number;
            hadRecentInput: boolean;
          })[])
            if (!e.hadRecentInput) sum += e.value;
        });
        observer.observe({ type: "layout-shift", buffered: true });
        // Buffered entries are delivered in a task of their own; give them one.
        setTimeout(() => {
          observer.disconnect();
          resolve(sum);
        }, 0);
      }),
  );
}
