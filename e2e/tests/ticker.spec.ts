import { expect, test } from "@playwright/test";
import { axeClean, collectConsoleErrors } from "./helpers.ts";

const band = ".signoff";
const svg = ".signoff .tk-svg";
const pauseBtn = "[data-js-ticker-pause]";
const paused = (page: import("@playwright/test").Page) =>
  page
    .locator(svg)
    .evaluate((s) => (s as unknown as SVGSVGElement).animationsPaused());

test("keyboard pause, hover pause, one announcement, Mayank still fits", async ({
  page,
  isMobile,
}) => {
  const errors = collectConsoleErrors(page);
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.locator(band).scrollIntoViewIfNeeded();
  await expect(page.locator(svg)).toHaveCount(1);
  await expect.poll(() => paused(page)).toBe(false);

  const btn = page.locator(pauseBtn);
  await expect(btn).toHaveText("Pause the ticker");
  // Focus inside the band pauses the ticker by itself, so the button is only isolated once focus has left: press it,
  // blur, move the mouse off the band, and check the state it set stays.
  await page.mouse.move(0, 0);
  await btn.focus();
  await expect(btn).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(btn).toHaveText("Play the ticker");
  await expect(btn).toHaveAccessibleName("Play the ticker");
  await btn.blur();
  await expect.poll(() => paused(page)).toBe(true);
  await btn.focus();
  await page.keyboard.press("Enter");
  await expect(btn).toHaveText("Pause the ticker");
  await btn.blur();
  await expect.poll(() => paused(page)).toBe(false);
  if (!isMobile) {
    const box = await page.locator(band).boundingBox();
    if (box) await page.mouse.move(box.x + box.width / 2, box.y + 8);
    await expect.poll(() => paused(page)).toBe(true);
    await page.mouse.move(0, 0);
    await expect.poll(() => paused(page)).toBe(false);
  }

  // exactly one list of the lines in the accessibility tree
  const lists = await page
    .locator(`${band} ul:not([aria-hidden="true"])`)
    .count();
  expect(lists).toBe(1);
  await expect(page.locator(".signoff .tk-static")).toBeHidden();

  // the word is whole and inside the band
  const word = await page.locator(".signoff .word").boundingBox();
  const b = await page.locator(band).boundingBox();
  expect(
    word &&
      b &&
      word.x >= b.x + 14 &&
      word.x + word.width <= b.x + b.width - 14,
  ).toBeTruthy();
  await axeClean(page, band);
  expect(errors).toEqual([]);
});

test("reduced motion: no ticker svg, the static list shows the lines", async ({
  browser,
}) => {
  const ctx = await browser.newContext({ reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await expect(page.locator(svg)).toHaveCount(0);
  await expect(page.locator(pauseBtn)).toHaveCount(0);
  const items = page.locator(".signoff .tk-static li");
  await expect(items).toHaveCount(5);
  await expect(items.first()).toBeVisible();
  await axeClean(page, band);
  await ctx.close();
});

test("the path is shorter on a phone than on a desktop", async ({ page }) => {
  const len = async (w: number) => {
    await page.setViewportSize({ width: w, height: 900 });
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    return page
      .locator(`${svg} path`)
      .evaluate((p) => (p as SVGPathElement).getTotalLength());
  };
  const small = await len(390);
  const large = await len(1440);
  expect(small).toBeLessThan(large);
});
