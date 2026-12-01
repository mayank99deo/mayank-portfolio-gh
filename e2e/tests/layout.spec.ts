import { expect, test } from "@playwright/test";
import {
  PENDING,
  axeClean,
  collectConsoleErrors,
  layoutShift,
  watchShift,
  noOverflow,
} from "./helpers.ts";

const MISSING = "/this-page-does-not-exist";

test("no page-level horizontal overflow", async ({ page }) => {
  await page.goto("/");
  await noOverflow(page, [360, 390, 768, 1013, 1440]);
  // 200% text zoom at 768 px.
  await page.setViewportSize({ width: 768, height: 900 });
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  await noOverflow(page, [768]);
});

test("the README sheet with a note open: no page-level horizontal overflow", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("[data-js-notes]").click();
  await page.locator('[data-js-keynote="1"]').click();
  await expect(page.locator("#note-readme")).toBeVisible();
  await noOverflow(page, [360, 390, 768, 1013, 1440]);
  await page.setViewportSize({ width: 768, height: 900 });
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  await noOverflow(page, [768]);
});

test("the graph's list view and Earlier: no page-level horizontal overflow (the grid scrolls inside itself)", async ({
  page,
}) => {
  await page.goto("/");
  await noOverflow(page, [360, 390, 768, 1013, 1440]);
  const list = page.getByRole("button", { name: "View as list" });
  await expect(async () => {
    // until the graph island hydrates, the click does nothing; once the list shows, the button is "View as graph"
    if (!(await page.locator("#cg-list").isVisible())) await list.click({ timeout: 500 });
    await expect(page.locator("#cg-list")).toBeVisible({ timeout: 500 });
  }).toPass();
  await noOverflow(page, [360, 390, 768, 1013, 1440]);
  await page.getByRole("group", { name: "Year" }).getByRole("button", { name: "Earlier" }).click();
  await expect(page.locator("#cg-title")).toHaveText(/^Before /);
  await noOverflow(page, [360, 390, 768, 1013, 1440]);
  await page.setViewportSize({ width: 768, height: 900 });
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  await noOverflow(page, [768]);
});

test("Home and 404 have no console errors", async ({ page }) => {
  const errors = collectConsoleErrors(page);
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  const response = await page.goto(MISSING);
  expect(response?.status()).toBe(404);
  await page.waitForLoadState("networkidle");
  expect(errors).toEqual([]);
});

test("internal links resolve or are pending", async ({ page }) => {
  await page.goto("/");
  const hrefs = await page.$$eval("a[href]", (as) =>
    as.map((a) => (a as HTMLAnchorElement).href),
  );
  const origin = new URL(page.url()).origin;
  const paths = new Set<string>();
  for (const href of hrefs) {
    const url = new URL(href);
    if (url.origin === origin) paths.add(url.pathname);
  }
  for (const path of paths) {
    const status = (await page.request.get(path)).status();
    const expected = PENDING.includes(path) ? 404 : 200;
    expect(status, `status of ${path}`).toBe(expected);
  }
});

test("Home and 404 pass axe", async ({ page }) => {
  await page.goto("/");
  await axeClean(page);
  await page.goto(MISSING);
  await axeClean(page);
});

test("Home does not shift", async ({ page }) => {
  await watchShift(page);
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  expect(await layoutShift(page)).toBeLessThanOrEqual(0.01);
});
