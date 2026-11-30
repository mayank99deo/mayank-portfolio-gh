import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { cardModel, orderFor } from "../../src/lib/cards.ts";
import { getFeatured } from "../../src/lib/content.ts";
import type { TrackKey } from "../../src/lib/cards.ts";
import {
  axeClean,
  collectConsoleErrors,
  layoutShift,
  watchShift,
  noOverflow,
} from "./helpers.ts";

const cards = getFeatured().map(cardModel);
const expected = (t: TrackKey) => orderFor(t, cards);
const button = (page: Page, name: string) =>
  page.getByRole("group", { name: "Show work by track" }).getByRole("button", {
    name,
    exact: true,
  });
const pin = (page: Page, slug: string) =>
  page.locator(`.pin[data-slug="${slug}"]`);

/** Card slugs in the order they are drawn: top to bottom, then left to right (CSS may differ from the DOM order). */
async function visual(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>(".pin")]
      .map((el) => ({
        slug: el.dataset.slug ?? "",
        r: el.getBoundingClientRect(),
      }))
      .sort((a, b) => a.r.top - b.r.top || a.r.left - b.r.left)
      .map((c) => c.slug),
  );
}
const dom = (page: Page) =>
  page
    .locator(".pin")
    .evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.slug));

test("shared track link paints sorted with zero layout shift; junk falls back to All", async ({
  page,
}) => {
  await watchShift(page);
  for (const track of ["automate", "create"] as const) {
    await page.goto(`/?track=${track}`);
    await page.waitForLoadState("networkidle");
    expect(await layoutShift(page), `layout shift for ${track}`).toBe(0);
    const order = expected(track);
    expect((await visual(page))[0], `first card for ${track}`).toBe(order[0]);
    expect(await visual(page)).toEqual(order);
    // hydrated: the DOM order is the drawn order too, and the pressed button is right
    await expect.poll(() => dom(page)).toEqual(order);
    await expect(
      button(page, track === "create" ? "Create" : "Automate"),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(button(page, "All")).toHaveAttribute("aria-pressed", "false");
  }
  await page.goto("/?track=zzz");
  await page.waitForLoadState("networkidle");
  await expect(button(page, "All")).toHaveAttribute("aria-pressed", "true");
  expect(
    await page.evaluate(() => document.documentElement.dataset.track),
  ).toBeUndefined();
  expect(await visual(page)).toEqual(expected("all"));
  expect(await layoutShift(page)).toBe(0);
});

test("clicking a track reorders, updates the URL and adds no history entry", async ({
  page,
}) => {
  const errors = collectConsoleErrors(page);
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  const before = await page.evaluate(() => history.length);
  await button(page, "Build").click();
  await expect.poll(() => dom(page)).toEqual(expected("build"));
  expect(await visual(page)).toEqual(expected("build"));
  expect(new URL(page.url()).searchParams.get("track")).toBe("build");
  expect(await page.evaluate(() => history.length)).toBe(before);
  await expect(button(page, "Build")).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByRole("status").filter({ hasText: "Showing" }),
  ).toHaveText(
    `Showing ${cards.filter((c) => c.tracks.includes("build")).length} Build projects first`,
  );
  // Automate has one project: singular, and its card leads
  await button(page, "Automate").click();
  await expect.poll(() => dom(page)).toEqual(expected("automate"));
  await expect(
    page.getByRole("status").filter({ hasText: "Showing" }),
  ).toHaveText("Showing 1 Automate project first");
  // cards off the track stay on the page, dimmed by colour (never hidden, never faded)
  for (const c of cards.filter((c) => !c.tracks.includes("automate"))) {
    await expect(pin(page, c.slug)).toBeVisible();
    expect(
      await pin(page, c.slug).evaluate((e) => getComputedStyle(e).opacity),
    ).toBe("1");
  }
  await button(page, "All").click();
  await expect.poll(() => dom(page)).toEqual(expected("all"));
  expect(new URL(page.url()).searchParams.has("track")).toBe(false);
  expect(await page.evaluate(() => history.length)).toBe(before);
  expect(errors).toEqual([]);
});

test("the diff opens with Enter and Space and the card keeps its size", async ({
  page,
}) => {
  await page.goto("/");
  const card = pin(page, "kisan-saathi");
  const summary = card.locator("summary");
  const details = card.locator("details");
  const box = await card.boundingBox();
  await summary.focus();
  await page.keyboard.press("Enter");
  await expect(details).toHaveJSProperty("open", true);
  await expect(summary).toHaveAccessibleName("Back to kisan-saathi");
  await expect(card.locator("ins")).toBeVisible();
  // the overlay hides these, so they must leave the tab order too
  await expect(card.locator(".pin-name a")).toBeHidden();
  await expect(card.locator(".pin-src")).toBeHidden();
  await expect(card.locator("del")).toBeVisible();
  const open = await card.boundingBox();
  expect([open?.width, open?.height]).toEqual([box?.width, box?.height]);
  await page.keyboard.press("Space");
  await expect(details).toHaveJSProperty("open", false);
  await expect(card.locator(".pin-name a")).toBeVisible();
  await expect(summary).toHaveAccessibleName(/^Before after/);
  await page.keyboard.press("Space");
  await expect(details).toHaveJSProperty("open", true);
  await axeClean(page, ".pinned-sec");
});

test("Home says he is building on the side and keeps the 95.4% line off", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("body")).toContainText("building on the side");
  expect(await page.locator("body").innerText()).not.toContain("95.4%");
  // every diff open: still no number from the diff's facts
  for (const s of await page.locator(".pin summary").all()) await s.click();
  expect(await page.locator("body").innerText()).not.toContain("95.4%");
});

test("source links only on public repos; the chips come from facts", async ({
  page,
}) => {
  await page.goto("/");
  for (const c of cards) {
    await expect(pin(page, c.slug).locator(".pin-src")).toHaveCount(
      c.source ? 1 : 0,
    );
    if (c.chip)
      await expect(pin(page, c.slug).locator(".pin-chip")).toHaveText(c.chip);
  }
  await expect(
    pin(page, "bim-automation-suite").locator(".pin-label"),
  ).toHaveText("Internal");
  await expect(pin(page, "knowai").locator(".pin-label.live")).toHaveText(
    "Live",
  );
});

test("Pinned has no page-level overflow and passes axe, with a track chosen", async ({
  page,
}) => {
  await page.goto("/?track=create");
  await page.waitForLoadState("networkidle");
  for (const s of await page.locator(".pin summary").all()) await s.click();
  await noOverflow(page, [360, 390, 768, 1013, 1440]);
  await axeClean(page);
  await page.setViewportSize({ width: 768, height: 900 });
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  await noOverflow(page, [768]);
});
