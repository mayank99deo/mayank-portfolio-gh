import { expect, test } from "@playwright/test";
import { profile } from "../../content/site.ts";
import type { Locator } from "@playwright/test";
import { axeClean, layoutShift, watchShift } from "./helpers.ts";

// Top-level projects in /content. Task 13 serves /palette.json; read the count from there once it exists.
const WORK_COUNT = 15;

/** Every way the approved number could be written: digits with or without spaces, dashes, dots or brackets. */
function phonePatterns(): RegExp[] {
  const ten = profile.phone.tel.replace(/\D/g, "").slice(-10);
  const loose = ten.split("").join("[\\s().-]{0,2}");
  return [new RegExp(loose), /\btel:\+?\d/i];
}

test("the Work tab counts the top-level projects", async ({ page }) => {
  await page.goto("/");
  const work = page
    .getByRole("navigation", { name: "Profile" })
    .locator('a[href="/work"]');
  await expect(work.locator(".counter")).toHaveText(String(WORK_COUNT));
  await expect(
    page
      .getByRole("navigation", { name: "Profile" })
      .locator('[aria-current="page"]'),
  ).toHaveText("Overview");
});

test("the title block reads Overview, 1 of 7, local", async ({ page }) => {
  await page.goto("/");
  const block = page.locator('dl[aria-label="About this page"]');
  const value = (label: string) =>
    block
      .locator("div", { has: page.locator("dt", { hasText: label }) })
      .locator("dd");
  await expect(value("Title")).toHaveText("Overview");
  await expect(value("Drawn by")).toHaveText(profile.name);
  await expect(value("Sheet no.")).toHaveText("1 of 7");
  // CI builds outside Vercel, so there is no commit SHA and no link.
  await expect(value("Revision")).toHaveText("local");
  await expect(value("Revision").locator("a")).toHaveCount(0);
  await expect(value("Date")).toHaveText(/^\d{1,2} [A-Z][a-z]{2} \d{4}$/);
});

test('"Mayank" fits inside the sign-off band', async ({ page }) => {
  await page.goto("/");
  const band = page.locator("[data-js-signoff]");
  await band.scrollIntoViewIfNeeded();
  const [word, box] = await band.evaluate((el) => {
    const w = el.querySelector("svg.word")!.getBoundingClientRect();
    const b = el.getBoundingClientRect();
    return [
      { top: w.top, bottom: w.bottom, left: w.left, right: w.right },
      { top: b.top, bottom: b.bottom, left: b.left, right: b.right },
    ];
  });
  expect(word.bottom).toBeLessThanOrEqual(box.bottom - 28);
  expect(word.top).toBeGreaterThanOrEqual(box.top + 28);
  expect(word.left).toBeGreaterThanOrEqual(box.left + 28);
  expect(word.right).toBeLessThanOrEqual(box.right - 28);
  // Scoped and exact: the sidebar avatar's alt text also contains the word.
  await expect(
    band.getByRole("img", { name: "Mayank", exact: true }),
  ).toBeVisible();
});

test("an unknown path gets the 404 page and a near miss gets a suggestion", async ({
  page,
}) => {
  const response = await page.goto("/no-such-page");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "This page took a different route.",
  );
  await expect(page.locator("[data-js-nf-error]")).toHaveText(
    "error: '/no-such-page' didn't match any page on this site.",
  );
  await expect(
    page.getByRole("link", { name: "Back to the profile" }),
  ).toHaveAttribute("href", "/");
  // The command palette is not built yet, so its "Search the site" button is in the markup but stays hidden
  // (base.css hides every [data-js-palette] control until the palette ships).
  const search = page.locator("main .nf-search[data-js-palette]");
  await expect(search).toHaveCount(1);
  await expect(search).toBeHidden();
  await expect(
    page.locator('dl[aria-label="About this page"] dd').nth(2),
  ).toHaveText("404");

  expect((await page.goto("/wrok"))?.status()).toBe(404);
  const hint = page.locator("[data-js-nf-hint]");
  await expect(hint).toHaveText("Did you mean /work?");
  await expect(hint.locator("a")).toHaveAttribute("href", "/work");
});

test("Home's HTML carries no form of the phone number", async ({ page }) => {
  const response = await page.goto("/");
  const html = (await response?.text()) ?? "";
  expect(html.length).toBeGreaterThan(0);
  for (const re of phonePatterns()) expect(html, String(re)).not.toMatch(re);
});

test("Home and the 404 pass axe", async ({ page }) => {
  await page.goto("/");
  await axeClean(page);
  await page.goto("/wrok");
  await expect(page.locator("[data-js-nf-hint] a")).toBeVisible();
  await axeClean(page);
});

const RAIL = "rgb(243, 192, 46)";
const ring = (l: Locator) =>
  l.evaluate((el) => {
    const s = getComputedStyle(el);
    return `${s.outlineStyle} ${s.outlineColor}`;
  });
const opacity = (l: Locator) =>
  l.evaluate((el) => getComputedStyle(el).opacity);

test("focus rings on night are yellow, paper buttons and the skip link included", async ({
  page,
}) => {
  await page.goto("/wrok");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  expect(await ring(skip)).toBe(`solid ${RAIL}`);
  const back = page.getByRole("link", { name: "Back to the profile" });
  await back.focus();
  expect(await ring(back)).toBe(`solid ${RAIL}`);
});

test("the head script hides the letters before any island runs, and they still appear if none ever does", async ({
  page,
}) => {
  await page.route(/\/_next\/static\/chunks\/[^?]*\.js(\?|$)/, (r) =>
    r.abort(),
  );
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-signoff", "armed");
  const letter = page.locator("svg.word path").first();
  expect(await opacity(letter)).toBe("0");
  await expect.poll(() => opacity(letter), { timeout: 10_000 }).toBe("1");
});

test("the sign-off types on once a third of the band is in view, even on a short page", async ({
  page,
}) => {
  await page.goto("/wrok");
  await page.evaluate(() =>
    window.scrollTo(0, document.documentElement.scrollHeight),
  );
  await expect(page.locator("[data-js-signoff]")).toHaveClass(/\bplay\b/);
  await expect
    .poll(() => opacity(page.locator("svg.word path").last()))
    .toBe("1");
});

test("under reduced motion the sign-off is never armed and shows in full", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator("html")).not.toHaveAttribute("data-signoff", /.+/);
  expect(await opacity(page.locator("svg.word"))).toBe("1");
  expect(await opacity(page.locator("svg.word path").first())).toBe("1");
});

test("the 404 error line keeps its height whatever the path, so filling it in shifts nothing", async ({
  page,
}) => {
  await watchShift(page);
  const height = async (path: string) => {
    await page.goto(path);
    const line = page.locator("[data-js-nf-error]");
    await expect(line).toContainText("error: ");
    return line.evaluate((el) => el.getBoundingClientRect().height);
  };
  const short = await height("/wrok");
  const long = await height(`/${"a-rather-long-folder-name/".repeat(5)}end`);
  // too long to echo: the generic wording, on a line of the same height
  await expect(page.locator("[data-js-nf-error]")).toContainText("error: this address");
  expect(long).toBe(short);
  expect(short).toBe(40);
  expect(await layoutShift(page)).toBeLessThanOrEqual(0.01);
});

test("the 404 never prints encoded words back", async ({ page }) => {
  await page.goto("/say%20anything%20here");
  const line = page.locator("[data-js-nf-error]");
  await expect(line).toHaveText("error: this address didn't match any page on this site.");
  await expect(page.locator("main")).not.toContainText(/anything/i);
});
