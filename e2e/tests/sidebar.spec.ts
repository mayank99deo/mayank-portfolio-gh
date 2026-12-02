import { expect, test } from "@playwright/test";
import { achievements } from "../../content/achievements.ts";
import { profile } from "../../content/site.ts";
import { axeClean, layoutShift, watchShift } from "./helpers.ts";

const side = (page: import("@playwright/test").Page) =>
  page.getByRole("complementary", { name: "About Mayank" });

test("the status pill reads role over company, and is not a link", async ({
  page,
}) => {
  await page.goto("/");
  const pill = side(page).locator(".status");
  await expect(pill.locator(".s-label")).toHaveText(profile.status.label);
  await expect(pill.locator(".s-label")).toHaveText(
    "Product Engineer · R&D (BIM)",
  );
  await expect(pill.locator(".s-org")).toHaveText("Pinnacle Infotech");
  await expect(pill.locator("a")).toHaveCount(0);
  await expect(side(page).getByRole("heading", { level: 1 })).toHaveText(
    "Mayank Narayan",
  );
});

test("Say hi goes to /contact and the phone number is not in the sidebar", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    side(page).getByRole("link", { name: "Say hi" }),
  ).toHaveAttribute("href", "/contact");
  const text = await side(page).innerText();
  expect(text).not.toContain(profile.phone.tel.replace(/\D/g, "").slice(-10));
});

test("eight badges, four to a row at 1440", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const badges = side(page).locator("button[data-js-badge]");
  await expect(badges).toHaveCount(achievements.length);
  expect(achievements.length).toBe(8);
  const tops = await badges.evaluateAll((els) =>
    els.map((e) => Math.round(e.getBoundingClientRect().top)),
  );
  const rows = [...new Set(tops)];
  expect(rows).toHaveLength(2);
  expect(tops.filter((t) => t === rows[0])).toHaveLength(4);
  for (const box of await badges.evaluateAll((els) =>
    els.map((e) => e.getBoundingClientRect().width),
  ))
    expect(Math.round(box)).toBe(64);
});

test("a badge opens the slip; Esc closes it and refocuses the badge", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const badge = side(page).locator("button[data-js-badge]").first();
  const slip = page.locator("#badge-slip");
  await expect(slip).toBeHidden();
  await expect(badge).toHaveAttribute("aria-controls", "badge-slip");
  await expect(badge).toHaveAttribute("aria-expanded", "false");
  await badge.click();
  await expect(badge).toHaveAttribute("aria-expanded", "true");
  await expect(slip).toBeVisible();
  const status = page
    .getByRole("status")
    .filter({ hasText: achievements[0].badge });
  await expect(status).toContainText(achievements[0].title);
  await expect(status).toBeAttached();
  await expect(slip.locator("b")).toHaveText(achievements[0].badge);
  await expect(slip).toContainText(achievements[0].title);
  await expect(slip).toContainText(achievements[0].detail);
  await expect(slip).toContainText("— Mayank");
  await page.keyboard.press("Escape");
  await expect(slip).toBeHidden();
  await expect(badge).toHaveAttribute("aria-expanded", "false");
  await expect(badge).toBeFocused();
  // Another badge swaps the text, and a second click on the same one closes it.
  const second = side(page).locator("button[data-js-badge]").nth(1);
  await second.click();
  await expect(slip.locator("b")).toHaveText(achievements[1].badge);
  await expect(badge).toHaveAttribute("aria-expanded", "false");
  await second.click();
  await expect(slip).toBeHidden();
});

test("each badge is named with its title, plus any words printed on it", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const badges = side(page).locator("button[data-js-badge]");
  for (const [i, a] of achievements.entries()) {
    const name = (await badges.nth(i).getAttribute("aria-label")) ?? "";
    expect(name.startsWith(`${a.badge}: ${a.title}`), name).toBe(true);
    // WCAG 2.5.3: text drawn on the sticker (a chip or the ticket's ordinal) is part of the name.
    const printed = await badges
      .nth(i)
      .evaluate((b) =>
        [...b.querySelectorAll("text")].map((t) => t.textContent).join(""),
      );
    expect(name).toContain(printed);
  }
});

test("Esc closes the slip but leaves focus where the visitor moved it", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await side(page).locator("button[data-js-badge]").first().click();
  await expect(page.locator("#badge-slip")).toBeVisible();
  // a real, visible control elsewhere on the page (the header search is hidden until the palette ships)
  const sayHi = page.locator("header.hdr a.say-hi");
  await expect(sayHi).toBeVisible();
  await sayHi.focus();
  await page.keyboard.press("Escape");
  await expect(page.locator("#badge-slip")).toBeHidden();
  await expect(sayHi).toBeFocused();
});

test("More about me is closed at 390 and open at 1440, with no layout shift", async ({
  page,
}) => {
  await watchShift(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const more = side(page).locator("details.more");
  await expect(more).not.toHaveAttribute("open", "");
  expect(await layoutShift(page)).toBe(0);
  // follows the viewport
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(more).toHaveAttribute("open", "");
  await page.reload();
  await expect(more).toHaveAttribute("open", "");
  expect(await layoutShift(page)).toBe(0);
});

test("the clock reads India time", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(side(page).locator("[data-js-clock]")).toHaveText(
    /^\d{1,2}:\d{2} (am|pm) in India$/,
  );
});

test("the avatar loads first and sits on its disc", async ({ page }) => {
  await page.goto("/");
  const img = side(page).locator(".sticker img");
  await expect(img).toHaveAttribute("fetchpriority", "high");
  await expect(img).toHaveAttribute("srcset", /300w.*600w/);
  await expect(img).toHaveAttribute("alt", profile.avatar.alt);
});

test("the sidebar lists role, place, links, achievements and channels", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const s = side(page);
  await expect(s).toContainText(profile.location);
  await expect(s.getByRole("link", { name: "Resume" })).toHaveAttribute(
    "href",
    "/resume",
  );
  await expect(s.getByRole("link", { name: "LinkedIn" })).toBeVisible();
  // shown only while the GitHub switch is on (profile.showGithub)
  await expect(s.getByRole("link", { name: "Code on GitHub" })).toHaveCount(
    profile.showGithub ? 1 : 0,
  );
  await expect(s.locator(".channels")).toContainText("I post as");
  await expect(s.locator(".channels a")).toHaveCount(0);
});

test("while the GitHub switch is off, no page links to his GitHub profile or its repos", async ({
  page,
}) => {
  test.skip(profile.showGithub, "the switch is on");
  const his = `a[href*="github.com/${profile.githubPrimary}" i]`;
  for (const path of [
    "/",
    "/work",
    "/work/kisan-saathi",
    "/creator",
    "/about",
    "/now",
    "/resume",
    "/contact",
    "/this-page-does-not-exist",
  ]) {
    await page.goto(path);
    await expect(page.locator(his), path).toHaveCount(0);
  }
  // other GitHub accounts still show: U-Cut's own org
  await page.goto("/work/u-cut");
  await expect(page.getByRole("link", { name: "Source" })).toHaveAttribute(
    "href",
    "https://github.com/U-Cut/u-cut",
  );
});

test("the sidebar passes axe, closed and open", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await axeClean(page);
  await side(page).locator("button[data-js-badge]").nth(3).click();
  await axeClean(page);
});
