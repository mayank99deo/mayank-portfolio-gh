import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { copy } from "../../content/site.ts";
import {
  axeClean,
  collectConsoleErrors,
  layoutShift,
  noOverflow,
  watchShift,
} from "./helpers.ts";

// The Meet Mayank reel on Home (spec §3, 2026-12-02): a click-to-play player. Nothing loads from the video host before
// the click; a click plays and a second click pauses; the scrubber and the keys work from the keyboard, and only inside
// the player; the frame never shifts the page. The checks read the media element's own state, so they hold whether or
// not this browser can decode the file.
const reel = copy.meetReel;
const HOST = new URL(reel.src).host;

const player = (page: Page) => page.locator("[data-js-reel]");
const video = (page: Page) => player(page).locator("video");
const bigPlay = (page: Page) =>
  player(page).getByRole("button", { name: `Play: ${reel.title}` });
const scrubber = (page: Page) =>
  player(page).getByRole("slider", { name: "Seek" });
const paused = (page: Page) =>
  video(page).evaluate((v: HTMLVideoElement) => v.paused);
const muted = (page: Page) =>
  video(page).evaluate((v: HTMLVideoElement) => v.muted);
const at = (page: Page) =>
  video(page).evaluate((v: HTMLVideoElement) => v.currentTime);

/** The island has hydrated (it marks its box), so the big button works. */
async function open(page: Page): Promise<void> {
  await page.goto("/");
  await expect(player(page)).toHaveAttribute("data-ready", "");
  await player(page).scrollIntoViewIfNeeded();
}

/** Presses the big button and waits until the media element reports it is playing. */
async function start(page: Page): Promise<void> {
  await bigPlay(page).click();
  await expect.poll(() => paused(page)).toBe(false);
}

test("the section sits after the README, with its words from the content", async ({
  page,
}) => {
  const errors = collectConsoleErrors(page);
  await open(page);
  await expect(
    page.getByRole("heading", { level: 2, name: reel.title }),
  ).toBeVisible();
  const order = await page
    .locator(".main > *")
    .evaluateAll((els) => els.map((e) => e.id || e.className));
  expect(order.indexOf("meet")).toBe(1);
  await expect(page.locator("#meet .meet-list li")).toHaveText(reel.covers);
  // a poster with its size set, no controls of the browser's own, and no download before a click
  await expect(video(page)).toHaveAttribute("preload", "none");
  await expect(video(page)).toHaveAttribute("poster", reel.poster);
  await expect(video(page)).not.toHaveAttribute("controls");
  await expect(video(page)).not.toHaveAttribute("autoplay");
  await expect(video(page)).not.toHaveAttribute("muted");
  expect(await muted(page)).toBe(false);
  await noOverflow(page, [360, 390, 768, 1013, 1440]);
  expect(errors).toEqual([]);
});

test("nothing comes from the video host before the click, and keys outside the player do nothing", async ({
  page,
}) => {
  const hits: string[] = [];
  page.on("request", (r) => {
    if (new URL(r.url()).host === HOST) hits.push(r.url());
  });
  await open(page);
  await page.waitForLoadState("networkidle");
  // the page's own keys: focus on the body, then the player's letters and Space
  await page.evaluate(() =>
    (document.activeElement as HTMLElement | null)?.blur(),
  );
  for (const key of ["k", "m", "f"]) await page.keyboard.press(key);
  expect(await paused(page)).toBe(true);
  expect(await muted(page)).toBe(false);
  expect(hits).toEqual([]);
  await start(page);
  await expect.poll(() => hits.length).toBeGreaterThan(0);
});

test("a click plays, a second click pauses, and the end shows Replay", async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (e) => pageErrors.push(e.message));
  await open(page);
  await start(page);
  await expect(bigPlay(page)).toHaveCount(0);
  await expect(player(page)).toHaveAttribute("data-state", "playing");
  await video(page).click();
  await expect.poll(() => paused(page)).toBe(true);
  await expect(
    player(page).getByRole("button", { name: "Play", exact: true }),
  ).toBeVisible();
  await expect(player(page).getByRole("status")).toHaveText("Paused");
  // the end: a Replay button over the last frame
  await video(page).evaluate((v: HTMLVideoElement) =>
    v.dispatchEvent(new Event("ended")),
  );
  await expect(
    player(page).getByRole("button", { name: `Replay: ${reel.title}` }),
  ).toBeVisible();
  expect(pageErrors).toEqual([]);
});

test("the scrubber and the player's keys work from the keyboard", async ({
  page,
}) => {
  await open(page);
  await start(page);
  // focus moved from the big button to the bar's play/pause button
  await expect(
    player(page).getByRole("button", { name: "Pause", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("k");
  await expect.poll(() => paused(page)).toBe(true);
  const seek = scrubber(page);
  await seek.focus();
  await seek.press("Home");
  await expect(seek).toHaveAttribute(
    "aria-valuetext",
    `0 of ${reel.durationS} seconds`,
  );
  await seek.press("ArrowRight");
  await seek.press("ArrowRight");
  await expect(seek).toHaveAttribute(
    "aria-valuetext",
    `10 of ${reel.durationS} seconds`,
  );
  await expect.poll(() => at(page)).toBeGreaterThanOrEqual(9.5);
  await seek.press("ArrowLeft");
  await expect(seek).toHaveAttribute(
    "aria-valuetext",
    `5 of ${reel.durationS} seconds`,
  );
  await page.keyboard.press("m");
  await expect.poll(() => muted(page)).toBe(true);
  await expect(
    player(page).getByRole("button", { name: "Unmute", exact: true }),
  ).toBeVisible();
  await page.keyboard.press("m");
  await expect.poll(() => muted(page)).toBe(false);
  await page.keyboard.press(" ");
  await expect.poll(() => paused(page)).toBe(false);
});

test("the bar fades while playing, comes back on pointer move, and stays while keyboard focus is inside", async ({
  page,
}) => {
  const bar = player(page).locator(".rp-bar");
  await open(page);
  await start(page); // a pointer start: focus sits on the bar's button, but not as keyboard focus
  await expect(player(page)).toHaveAttribute("data-idle", "", {
    timeout: 6000,
  });
  await expect(bar).toHaveCSS("opacity", "0");
  await player(page).hover({ position: { x: 24, y: 24 } });
  await expect(player(page)).not.toHaveAttribute("data-idle");
  await expect(bar).toHaveCSS("opacity", "1");
  // keyboard focus inside keeps it up, even once the pointer has gone quiet: Shift+Tab from play/pause to the scrubber
  await page.keyboard.press("Shift+Tab");
  await expect(scrubber(page)).toBeFocused();
  await expect(player(page)).toHaveAttribute("data-idle", "", {
    timeout: 6000,
  });
  await expect(bar).toHaveCSS("opacity", "1");
});

test("under reduced motion the bar never fades", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  await start(page);
  await expect(player(page)).toHaveAttribute("data-idle", "", {
    timeout: 6000,
  });
  await expect(player(page).locator(".rp-bar")).toHaveCSS("opacity", "1");
});

test("the player never shifts the page", async ({ page }) => {
  await watchShift(page);
  await open(page);
  const box = await player(page).boundingBox();
  expect(box).not.toBeNull();
  // the frame is 9:16 from the first paint (3 px border on each side)
  const ratio = (box!.width - 6) / (box!.height - 6);
  expect(Math.abs(ratio - reel.width / reel.height)).toBeLessThan(0.01);
  await page.waitForLoadState("networkidle");
  expect(await layoutShift(page)).toBeLessThanOrEqual(0.01);
});

test("axe is clean before and after play", async ({ page }) => {
  await open(page);
  await axeClean(page, "#meet");
  await start(page);
  await player(page).hover();
  await axeClean(page, "#meet");
});
