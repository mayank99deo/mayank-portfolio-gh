import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { workList } from "../../src/lib/work.ts";
import { matches, parseFilter } from "../../src/lib/work-filter.ts";
import {
  axeClean,
  collectConsoleErrors,
  layoutShift,
  noOverflow,
  watchShift,
} from "./helpers.ts";

const { grid, archive } = workList();
const all = [...grid, ...archive];
const visibleSlugs = (page: Page) =>
  page
    .locator("[data-js-work-item]")
    .evaluateAll((els) =>
      els
        .filter((e) => (e as HTMLElement).offsetParent !== null)
        .map(
          (e) =>
            e.querySelector("a")?.getAttribute("href")?.replace("/work/", "") ??
            "",
        ),
    );
const expectedFor = (search: string) =>
  all.filter((c) => matches(c, parseFilter(search))).map((c) => c.slug);

test("shared filter link paints filtered with zero layout shift; junk falls back to all", async ({
  page,
}) => {
  await watchShift(page);
  await page.goto("/work?track=automate&type=work");
  await page.waitForLoadState("networkidle");
  expect(await layoutShift(page)).toBeLessThanOrEqual(0.01);
  const want = expectedFor("?track=automate&type=work");
  expect(want.length).toBeGreaterThan(0);
  expect((await visibleSlugs(page)).sort()).toEqual([...want].sort());
  await page.goto("/work?track=zzz");
  await page.waitForLoadState("networkidle");
  expect(await visibleSlugs(page)).toHaveLength(all.length);
});

test("changing a select filters, updates the URL without a reload, and announces the count", async ({
  page,
}) => {
  await page.goto("/work");
  await page.waitForLoadState("networkidle");
  const marker = await page.evaluate(() => {
    (window as unknown as { __kept: number }).__kept = 1;
    return history.length;
  });
  await page.getByLabel("Track").selectOption("create");
  await expect(page).toHaveURL(/\/work\?track=create$/);
  const want = expectedFor("?track=create");
  expect((await visibleSlugs(page)).sort()).toEqual([...want].sort());
  await expect(page.getByRole("status")).toHaveText(
    `Showing ${want.length} of ${all.length}`,
  );
  expect(
    await page.evaluate(
      () => (window as unknown as { __kept?: number }).__kept,
    ),
  ).toBe(1);
  expect(await page.evaluate(() => history.length)).toBe(marker);
  // a pair with no match shows the blankslate, and clearing brings everything back
  await page.getByLabel("Type").selectOption("open-source");
  await page.getByLabel("Track").selectOption("analyse");
  await expect(
    page.getByRole("heading", { name: "No projects match." }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Clear filters" }).click();
  await expect(page).toHaveURL(/\/work$/);
  expect(await visibleSlugs(page)).toHaveLength(all.length);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("the selects filter and the Filter button is there", async ({
    page,
  }) => {
    await page.goto("/work");
    await expect(page.getByRole("button", { name: "Filter" })).toBeVisible();
    await page.getByLabel("Type").selectOption("creator");
    const want = expectedFor("?type=creator");
    expect((await visibleSlugs(page)).sort()).toEqual([...want].sort());
  });
});

test("every card and archive row links to a page that returns 200", async ({
  page,
  request,
}) => {
  await page.goto("/work");
  const hrefs = await page
    .locator("[data-js-work-item] a[href^='/work/']")
    .evaluateAll((els) => [
      ...new Set(els.map((e) => e.getAttribute("href")!)),
    ]);
  expect(hrefs.length).toBeGreaterThanOrEqual(all.length);
  for (const href of hrefs) {
    const res = await request.get(href);
    expect(res.status(), href).toBe(200);
  }
});

test("axe, console and overflow", async ({ page }) => {
  const errors = collectConsoleErrors(page);
  await page.goto("/work");
  await page.waitForLoadState("networkidle");
  await axeClean(page);
  await noOverflow(page, [360, 390, 768, 1013, 1440]);
  await page.setViewportSize({ width: 768, height: 900 });
  await page.addStyleTag({ content: "html{font-size:200%}" });
  await noOverflow(page, [768]);
  expect(errors).toEqual([]);
});
