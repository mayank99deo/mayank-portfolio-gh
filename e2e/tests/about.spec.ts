import { expect, test } from "@playwright/test";
import { pages } from "../../content/pages.ts";
import {
  axeClean,
  collectConsoleErrors,
  layoutShift,
  noOverflow,
  watchShift,
} from "./helpers.ts";

// /about, the wiki page: the story on the up line, achievements, the certificate wall and its dialog.
const chapters = pages.about.chapters;
const WIDTHS = [360, 390, 768, 1013, 1440];

test("seven chapters in order between three boards", async ({ page }) => {
  await page.goto("/about");
  const items = page.locator("ol.spine > li");
  await expect(items).toHaveCount(7);
  await expect(items.locator("h2")).toHaveText(chapters.map((c) => c.title));
  await expect(page.locator("ol.spine .board")).toHaveText(["Deoghar", "Mesra", "Bangalore"]);
  // each board sits inside the chapter it belongs to
  for (const c of chapters) {
    const n = await page.locator(`ol.spine > li#${c.id} .board`).count();
    expect(n, c.id).toBe(c.board === undefined ? 0 : 1);
  }
  await expect(page.locator("#achievements h2")).toHaveText("Achievements");
  await expect(page.locator("#beyond h2")).toHaveText("Beyond work");
});

test("the Pages list marks the chapter in view", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/about");
  const nav = page.locator("nav[data-js-spy]");
  await expect(nav.locator('a[aria-current="location"]')).toHaveCount(1);
  await page.locator("#beyond").scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(nav.locator('a[aria-current="location"]')).toHaveText("Beyond work");
});

test("certificate viewer: keyboard open, Esc closes, focus returns", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/about");
  const frame = page.locator("a[data-js-cert]").nth(1);
  const dialog = page.locator("dialog[data-js-cert-dialog]");
  // wait for the island: a click now opens the dialog, not the image
  await frame.focus();
  await expect(async () => {
    await page.keyboard.press("Enter");
    await expect(dialog).toBeVisible({ timeout: 500 });
  }).toPass();
  await expect(dialog.getByRole("button", { name: "Close" })).toBeFocused();
  await expect(dialog.locator("img")).toHaveAttribute("alt", /Jharkhand State Level/);
  await axeClean(page, "dialog[data-js-cert-dialog]");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(frame).toBeFocused();
  // the Close button and the backdrop also close it
  await frame.click();
  await dialog.getByRole("button", { name: "Close" }).click();
  await expect(dialog).toBeHidden();
  await frame.click();
  await page.mouse.click(5, 5);
  await expect(dialog).toBeHidden();
  await expect(frame).toBeFocused();
});

test.describe("with JS off", () => {
  test.use({ javaScriptEnabled: false });
  test("a frame links to its image", async ({ page }) => {
    await page.goto("/about");
    const frame = page.locator("a[data-js-cert]");
    await expect(frame).toHaveCount(4);
    await expect(frame.first()).toHaveAttribute("href", /^\/certificates\/.+\.webp$/);
  });
});

test("certificate images have width and height and do not shift the page", async ({ page }) => {
  await watchShift(page);
  await page.goto("/about");
  const imgs = page.locator(".cert-frame img");
  await expect(imgs).toHaveCount(4);
  for (const img of await imgs.all()) {
    await expect(img).toHaveAttribute("width", "1600");
    await expect(img).toHaveAttribute("height", /^\d+$/);
    await expect(img).toHaveAttribute("alt", /.{20,}/);
  }
  await page.locator("#wall").scrollIntoViewIfNeeded();
  expect(await layoutShift(page)).toBeLessThan(0.02);
});

test("Home's All achievements link lands on #achievements", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.getByRole("link", { name: "All achievements" }).click();
  await expect(page).toHaveURL(/\/about#achievements$/);
  await expect(page.locator("#achievements")).toBeInViewport();
});

test("axe, console and overflow", async ({ page }) => {
  const errors = collectConsoleErrors(page);
  await page.goto("/about");
  await axeClean(page);
  await noOverflow(page, WIDTHS);
  await page.setViewportSize({ width: 768, height: 900 });
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  await noOverflow(page, [768]);
  expect(errors).toEqual([]);
});
