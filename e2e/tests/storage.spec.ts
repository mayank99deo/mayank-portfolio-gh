import { expect, test } from "@playwright/test";
import { copy } from "../../content/site.ts";
import { collectConsoleErrors } from "./helpers.ts";

// With Web Storage blocked (Safari private mode, blocked site data), Home still loads quietly and every piece that
// remembers something keeps working for the life of the page.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const boom = () => {
      throw new DOMException("blocked", "SecurityError");
    };
    for (const name of ["localStorage", "sessionStorage"]) {
      Object.defineProperty(window, name, { configurable: true, get: boom });
    }
  });
});

test("Home loads with no console error", async ({ page }) => {
  const errors = collectConsoleErrors(page);
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Mayank Narayan");
  expect(errors).toEqual([]);
});

test("the banner, notes, composer and ticket still work", async ({ page, isMobile }) => {
  const errors = collectConsoleErrors(page);
  await page.clock.install();
  await page.goto("/");
  await page.waitForLoadState("networkidle");

  // banner: answering it hides it for the page
  await page.locator('[data-js-banner="no"]').click();
  await expect(page.locator(".banner")).toBeHidden();

  // notes: the header button turns them on
  const notes = page.locator("[data-js-notes]");
  await notes.click();
  await expect(notes).toHaveAttribute("aria-pressed", "true");

  // composer: typing and sending still lands on /contact with no query string
  const form = page.locator("form.letter");
  await form.getByRole("textbox", { name: "Your message" }).fill("Hi Mayank");
  await form.getByRole("button", { name: copy.composer.button }).click();
  await page.waitForURL((url) => url.pathname === "/contact");
  expect(await page.evaluate(() => location.search)).toBe("");

  // ticket: back on Home, a section read for 1.5 s is punched in memory
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  if (isMobile) await page.locator(".jt-tab").click();
  await page.locator('[data-js-stop="readme"]').evaluate((el) => el.scrollIntoView({ block: "start" }));
  await page.waitForTimeout(250);
  await page.clock.runFor(1600);
  // the section next to it can be mostly on screen too, so the count is "at least one"
  await expect(page.locator(".jt-count")).toHaveText(/^[1-7] of 7 sections read$/);
  // storage is blocked in this spec, so nothing is read from it: the card's own printed rings show the punch
  await expect(page.locator('.jt-holes li[data-punched="true"]').first()).toBeAttached();
  expect(errors).toEqual([]);
});
