import { expect, test } from "@playwright/test";
import { profile } from "../../content/site.ts";
import { axeClean } from "./helpers.ts";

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
  await expect(page.getByRole("img", { name: "Mayank" })).toBeVisible();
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
  await expect(
    page.getByRole("button", { name: /Search the site/ }),
  ).toBeVisible();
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
