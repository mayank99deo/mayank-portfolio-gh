import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { copy } from "../../content/site.ts";
import { facts } from "../../content/facts.ts";
import { STORE } from "../../src/lib/keys.ts";
import { axeClean, layoutShift, watchShift } from "./helpers.ts";

// Numbers ledger, reel cards and the "Write to me" composer (design v3 §5.5, §5.6; spec §5.10).
const ledger = (page: Page) => page.locator("ol.ledger");
const posters = (page: Page) => page.locator("a.poster");
const composer = (page: Page) => page.locator("form.letter");

/** What a screen reader hears for a big number: the drawn arrow is read as " to ". */
const spoken = (big: string) => big.replace(/\s*→\s*/, " to ");

/**
 * The page island has hydrated: its clock effect has replaced the sidebar's "India time" placeholder. The composer's
 * submit listener is attached in the same effect flush (page-behaviour.tsx), so it is in place too.
 */
async function islandReady(page: Page): Promise<void> {
  await expect(page.locator("[data-js-clock]")).not.toHaveText("India time");
}

/** Each li's height, in px. */
const rowHeights = (page: Page) =>
  ledger(page)
    .locator("li")
    .evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height));

test("the ledger order matches the content", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", {
      level: 2,
      name: "Things I can put a number on",
    }),
  ).toBeVisible();
  const rows = ledger(page).locator("li");
  await expect(rows).toHaveCount(copy.numbers.length);
  await expect(rows.locator("b")).toHaveText(
    copy.numbers.map((r) => spoken(r.big ?? facts[r.fact].value)),
  );
  await expect(rows.locator(":scope > span")).toHaveText(
    copy.numbers.map((r) => r.text),
  );
  for (const [i, r] of copy.numbers.entries()) {
    const link = rows.nth(i).getByRole("link");
    await expect(link).toHaveText(r.link);
    await expect(link).toHaveAttribute("href", r.href);
  }
  // the one quiet row (KnowAi) closes the page
  await expect(ledger(page).locator("li.quiet")).toHaveCount(1);
  await expect(rows.last()).toHaveClass(/\bquiet\b/);
});

test("the ledger rows sit on the 32 px rules at 390 (and 360 and 1440)", async ({
  page,
}) => {
  await page.goto("/");
  for (const width of [390, 360, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const heights = await rowHeights(page);
    expect(heights.length).toBe(copy.numbers.length);
    for (const [i, h] of heights.entries()) {
      expect(h, `row ${i} at ${width}px`).toBeGreaterThanOrEqual(32);
      expect(
        Math.abs(h - Math.round(h / 32) * 32),
        `row ${i} is ${h}px at ${width}px`,
      ).toBeLessThan(0.5);
    }
    // the first rule sits one line below the page's top edge, so the rows start on a rule
    const top = await ledger(page).evaluate(
      (ol) =>
        (ol.querySelector("li") as HTMLElement).getBoundingClientRect().top -
        ol.getBoundingClientRect().top,
    );
    expect(top).toBeCloseTo(32, 1);
  }
});

test("each reel card's height is width × 1.25", async ({ page }) => {
  await page.goto("/");
  await expect(posters(page)).toHaveCount(copy.reels.length);
  for (const box of await posters(page).evaluateAll((els) =>
    els.map((e) => {
      const r = e.getBoundingClientRect();
      return { w: r.width, h: r.height };
    }),
  ))
    expect(Math.abs(box.h - box.w * 1.25)).toBeLessThanOrEqual(1);
  // no embeds and no third-party frames until Mayank's reel links arrive
  await expect(page.locator(".reels iframe")).toHaveCount(0);
  // the cards link to the channels on /creator, and each name contains the caption it prints (WCAG 2.5.3)
  for (const [i, r] of copy.reels.entries()) {
    const card = posters(page).nth(i);
    await expect(card).toHaveAttribute("href", r.href);
    const name =
      (await card.getAttribute("aria-label")) ??
      (await card.textContent()) ??
      "";
    expect(name.replace(/\s+/g, " ")).toContain(r.caption.replace(/\*/g, ""));
  }
  await expect(
    page.getByRole("link", { name: "All channels" }),
  ).toHaveAttribute("href", "/creator");
});

test('typing then "Next: your email" stores the draft and lands on /contact with an empty location.search', async ({
  page,
}) => {
  await page.goto("/");
  await islandReady(page);
  const field = composer(page).getByRole("textbox", { name: "Your message" });
  await expect(field).toHaveAttribute("placeholder", copy.composer.placeholder);
  expect(await field.getAttribute("name")).toBeNull();
  await field.fill("  Hi Mayank, a question about Revit.  ");
  await composer(page)
    .getByRole("button", { name: copy.composer.button })
    .click();
  await page.waitForURL((url) => url.pathname === "/contact");
  expect(await page.evaluate(() => location.search)).toBe("");
  expect(
    await page.evaluate((k) => sessionStorage.getItem(k), STORE.draft),
  ).toBe("Hi Mayank, a question about Revit.");
});

test("an empty composer leaves no draft behind", async ({ page }) => {
  await page.goto("/");
  await islandReady(page);
  await page.evaluate(
    (k) => sessionStorage.setItem(k, "old words"),
    STORE.draft,
  );
  await composer(page)
    .getByRole("button", { name: copy.composer.button })
    .click();
  await page.waitForURL((url) => url.pathname === "/contact");
  expect(
    await page.evaluate((k) => sessionStorage.getItem(k), STORE.draft),
  ).toBeNull();
});

test.describe("without JS", () => {
  test.use({ javaScriptEnabled: false });

  test("the composer still goes to /contact, and the URL carries no text", async ({
    page,
  }) => {
    await page.goto("/");
    await composer(page)
      .getByRole("textbox", { name: "Your message" })
      .fill("Hi Mayank, a private line.");
    await composer(page)
      .getByRole("button", { name: copy.composer.button })
      .click();
    await page.waitForURL((url) => url.pathname === "/contact");
    const url = new URL(page.url());
    expect(url.search).toBe("");
    expect(page.url()).not.toContain("private");
  });
});

test("scrolling to the composer does not shift the page", async ({ page }) => {
  await watchShift(page);
  await page.goto("/");
  await composer(page).scrollIntoViewIfNeeded();
  await page.waitForLoadState("networkidle");
  expect(await layoutShift(page)).toBeLessThanOrEqual(0.01);
});

test("the three sections pass axe", async ({ page }) => {
  await page.goto("/");
  for (const sel of ["#numbers", "#reels", "#write"]) await axeClean(page, sel);
});
