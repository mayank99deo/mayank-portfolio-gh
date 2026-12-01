import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { STOPS } from "../../src/lib/ticket.ts";
import { axeClean, collectConsoleErrors } from "./helpers.ts";

// The Journey ticket (design §5.10): a hole punched per Home section read for 1.5 s, then "Next station". Playwright's
// clock skips the dwell time, so no test waits for real seconds.

const ticket = (page: Page) =>
  page.getByRole("region", { name: "Journey ticket" });
const count = (page: Page) => page.locator(".jt-count");
const tab = (page: Page) => page.locator(".jt-tab");
const stop = (page: Page, id: string) => page.locator(`[data-js-stop="${id}"]`);

/** Brings a section to the top of the viewport, lets the dwell pass, and waits for the punch. */
async function read(page: Page, id: string) {
  await stop(page, id).evaluate((el) => el.scrollIntoView({ block: "start" }));
  await page.waitForTimeout(250);
  await page.clock.runFor(1600);
}

/** The punched set, read from the visit's storage; [] when nothing is stored yet. */
const punched = async (page: Page): Promise<string[]> =>
  JSON.parse(
    (await page.evaluate(() => sessionStorage.getItem("ticket"))) ?? "[]",
  );

/** On a phone the card hides while the sign-off band is in view: back to the top before looking at it. */
const toTop = (page: Page) => page.evaluate(() => window.scrollTo(0, 0));

test.beforeEach(async ({ page }) => {
  await page.clock.install();
});

test("every section is marked, and each one read punches a hole", async ({
  page,
  isMobile,
}) => {
  const errors = collectConsoleErrors(page);
  await page.goto("/");
  for (const id of STOPS) await expect(stop(page, id)).toHaveCount(1);
  if (isMobile) await tab(page).click();
  await expect(count(page)).toHaveText("0 of 7 sections read");
  // a neighbouring section can be mostly on screen too, so assert the punched set, never an exact count
  let before = 0;
  for (const id of STOPS) {
    await read(page, id);
    await expect.poll(() => punched(page)).toContain(id);
    const now = (await punched(page)).length;
    expect(now).toBeGreaterThanOrEqual(before);
    before = now;
  }
  await expect
    .poll(async () => (await punched(page)).length)
    .toBe(STOPS.length);
  await toTop(page);
  // the seventh punch turns the ticket over
  await expect(ticket(page).locator(".jt-next")).toHaveText("Groww autotrader");
  await expect(
    ticket(page).getByRole("link", { name: "Up next, on the board" }),
  ).toHaveAttribute("href", "/now");
  await expect(ticket(page).locator(".jt-note")).toHaveText(
    "Personal, educational project. Not financial advice.",
  );
  await expect(page.locator(".jt [role=status]")).toContainText(
    "Next station: Groww autotrader.",
  );
  expect(errors).toEqual([]);
});

test("a section skimmed past is not punched", async ({ page, isMobile }) => {
  await page.goto("/");
  if (isMobile) await tab(page).click();
  await stop(page, "pinned").evaluate((el) =>
    el.scrollIntoView({ block: "start" }),
  );
  await page.waitForTimeout(250);
  await page.clock.runFor(800);
  await stop(page, "composer").evaluate((el) =>
    el.scrollIntoView({ block: "start" }),
  );
  await page.waitForTimeout(250);
  await page.clock.runFor(800);
  expect(await punched(page)).not.toContain("pinned");
});

test("a reload keeps the punches", async ({ page, isMobile }) => {
  await page.goto("/");
  await read(page, "readme");
  await expect
    .poll(() => page.evaluate(() => sessionStorage.getItem("ticket")))
    .toContain("readme");
  await page.reload();
  if (isMobile) await tab(page).click();
  await expect(count(page)).toHaveText(/^[1-7] of 7 sections read$/);
});

test("the cross hides it until a new context", async ({
  page,
  browser,
  isMobile,
}) => {
  await page.goto("/");
  if (isMobile) await tab(page).click();
  await page
    .locator(".jt-front")
    .getByRole("button", { name: "Hide the journey ticket" })
    .click();
  await expect(ticket(page)).toHaveCount(0);
  // focus lands on a neighbour, not <body>, and the dismissal is announced from the permanent status line
  await expect(
    page.locator("aside[aria-label='About Mayank'] :focus"),
  ).toHaveCount(1);
  await expect(page.locator("body")).not.toBeFocused();
  await expect(page.locator(".jt [role=status]")).toHaveText(
    "Journey ticket hidden for this visit.",
  );
  await page.reload();
  await expect(ticket(page)).toHaveCount(0);
  const fresh = await browser.newContext();
  const p2 = await fresh.newPage();
  await p2.goto("/");
  await expect(ticket(p2)).toHaveCount(1);
  await fresh.close();
});

test("on a phone only the tab shows, and Esc closes the card", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "phone only");
  await page.goto("/");
  await expect(tab(page)).toBeVisible();
  await expect(page.locator(".jt-card")).toBeHidden();
  const box = await tab(page).boundingBox();
  expect(box?.width).toBe(24);
  expect(box?.height).toBeGreaterThanOrEqual(44);
  await expect(tab(page)).toHaveAccessibleName(/Journey ticket, 0\/7/);
  await tab(page).click();
  await expect(page.locator(".jt-card")).toBeVisible();
  await expect(tab(page)).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  await expect(page.locator(".jt-card")).toBeHidden();
});

test("on a phone the tab hides while the sign-off band is in view", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "phone only");
  await page.goto("/");
  await expect(tab(page)).toBeVisible();
  await page.locator("[data-js-signoff]").scrollIntoViewIfNeeded();
  await expect(tab(page)).toBeHidden();
  const band = await page.locator("[data-js-signoff]").boundingBox();
  expect(band).not.toBeNull();
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(tab(page)).toBeVisible();
});

test("on a desk it sits at the end of the sidebar and sticks in the corner", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "desktop only");
  await page.goto("/");
  const side = page.getByRole("complementary", { name: "About Mayank" });
  await expect(side.locator(".jt")).toBeVisible();
  await expect(tab(page)).toBeHidden();
  const size = await page.locator(".jt-card").boundingBox();
  expect(size?.width).toBe(240);
  expect(size?.height).toBe(120);
  await page.evaluate(() => window.scrollTo(0, 3000));
  await page.waitForTimeout(150);
  const top = await page
    .locator(".jt")
    .evaluate((el) => el.getBoundingClientRect().top);
  expect(top).toBeGreaterThanOrEqual(0);
  expect(top).toBeLessThanOrEqual(24);
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("the flip has no running animation or transition", async ({
    page,
    isMobile,
  }) => {
    await page.goto("/");
    if (isMobile) await tab(page).click();
    for (const id of STOPS) await read(page, id);
    await toTop(page);
    await expect(ticket(page).locator(".jt-next")).toBeVisible();
    const running = await page.evaluate(
      () =>
        document.querySelector(".jt")?.getAnimations({ subtree: true }).length,
    );
    expect(running).toBe(0);
  });
});

test("axe is clean on the open card", async ({ page, isMobile }) => {
  await page.goto("/");
  if (isMobile) await tab(page).click();
  await axeClean(page, ".jt");
  for (const id of STOPS) await read(page, id);
  await toTop(page);
  await expect(ticket(page).locator(".jt-next")).toBeVisible();
  await axeClean(page, ".jt");
});

test.describe("without JS", () => {
  test.use({ javaScriptEnabled: false });
  test("the ticket's controls are not offered", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".jt")).toBeHidden();
    await expect(page.locator(".jt-tab")).toBeHidden();
  });
});
