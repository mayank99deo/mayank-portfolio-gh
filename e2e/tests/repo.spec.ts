import { expect, test } from "@playwright/test";
import { projects } from "../../content/projects.ts";
import { profile } from "../../content/site.ts";
import { axeClean, collectConsoleErrors, noOverflow } from "./helpers.ts";

// /work/<slug>: one repository page per top-level project.
const TOP = (
  projects as readonly {
    slug: string;
    parent?: string;
    draft?: boolean;
    repo: { name: string };
  }[]
).filter((p) => !p.parent && !p.draft);

const WIDTHS = [360, 390, 768, 1013, 1440];

test("every top-level project page returns 200 with its name as h1", async ({
  page,
}) => {
  for (const p of TOP) {
    const response = await page.goto(`/work/${p.slug}`);
    expect(response?.status(), p.slug).toBe(200);
    await expect(page.locator("h1 .repo-name")).toHaveText(p.repo.name);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  }
});

test("Kisan Saathi shows its archive banner, five sections and its milestone", async ({
  page,
}) => {
  await page.goto("/work/kisan-saathi");
  await expect(page.locator(".repo-banner")).toContainText("archived");
  const tabs = page.getByRole("navigation", { name: "Project sections" });
  await expect(tabs.locator("a")).toHaveCount(5);
  for (const id of [
    "readme",
    "how-it-works",
    "before-after",
    "ideas",
    "milestones",
  ])
    await expect(page.locator(`section#${id}`)).toHaveCount(1);
  await expect(page.locator("#milestones .release")).toHaveCount(1);
  await expect(page.locator("#milestones")).toContainText("Latest");
  await expect(page.locator("#milestones time")).toHaveText("22 May 2026");
  await expect(page.locator(".btn-off")).toHaveText("Site archived");
  // the Source button follows the GitHub switch (profile.showGithub)
  const source = page.getByRole("link", { name: "Source" });
  if (profile.showGithub)
    await expect(source).toHaveAttribute(
      "href",
      "https://github.com/mayank29deo/KisanSaathi",
    );
  else await expect(source).toHaveCount(0);
});

test("the BIM page has no img, video or iframe in main", async ({ page }) => {
  await page.goto("/work/bim-automation-suite");
  await expect(page.locator(".repo-banner")).toContainText("capability level");
  await expect(
    page.locator("main img, main video, main iframe, main picture"),
  ).toHaveCount(0);
  await expect(page.locator("#tools .folder")).toHaveCount(4);
  await expect(page.locator("#ideas, #milestones")).toHaveCount(0);
  // Every stylesheet loads on every page: another page's .folder rules once shrank these to 2 px.
  const widths = await page
    .locator("#tools .pl, #tools .dv")
    .evaluateAll((els) => els.map((e) => e.getBoundingClientRect().width));
  expect(widths.length).toBeGreaterThan(0);
  for (const w of widths) expect(w).toBeGreaterThan(200);
});

test("a README keeps its own headings, not the resume's", async ({ page }) => {
  await page.goto("/work/kisan-saathi");
  const h = page.locator("#readme .rd-h").first();
  await expect(h).toBeVisible();
  const style = await h.evaluate((e) => {
    const s = getComputedStyle(e);
    return { transform: s.textTransform, size: parseFloat(s.fontSize) };
  });
  expect(style.transform).toBe("none");
  expect(style.size).toBeGreaterThanOrEqual(18);
});

test("the trading page shows the disclaimer above the README", async ({
  page,
}) => {
  await page.goto("/work/groww-autotrader");
  const note = page.locator(".repo-banner", {
    hasText: "Not financial advice",
  });
  await expect(note).toBeVisible();
  const [a, b] = await Promise.all([
    note.boundingBox(),
    page.locator("#readme").boundingBox(),
  ]);
  expect(a && b && a.y + a.height <= b.y).toBe(true);
});

test("section tabs mark the section in view", async ({ page }) => {
  await page.goto("/work/kisan-saathi");
  const tabs = page.getByRole("navigation", { name: "Project sections" });
  await expect(tabs.locator('a[href="#readme"]')).toHaveAttribute(
    "aria-current",
    "location",
  );
  await page
    .locator("#before-after")
    .evaluate((el) =>
      window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 4),
    );
  await expect(tabs.locator('a[href="#before-after"]')).toHaveAttribute(
    "aria-current",
    "location",
  );
  await expect(tabs.locator('a[aria-current="location"]')).toHaveCount(1);
});

test("the diff switches between unified and split", async ({ page }, info) => {
  test.skip(
    info.project.name === "phone",
    "below 640 px the diff is always unified",
  );
  await page.goto("/work/kisan-saathi");
  const diff = page.locator("#before-after .dv").first();
  const sides = diff.locator(".dv-side");
  const tops = async () =>
    Promise.all([sides.nth(0).boundingBox(), sides.nth(1).boundingBox()]);
  let [before, after] = await tops();
  expect(after!.y).toBeGreaterThan(before!.y);
  await diff.getByText("Split", { exact: true }).click();
  [before, after] = await tops();
  expect(Math.abs(after!.y - before!.y)).toBeLessThan(1);
  expect(after!.x).toBeGreaterThan(before!.x);
  await diff.getByText("Unified", { exact: true }).click();
  [before, after] = await tops();
  expect(after!.y).toBeGreaterThan(before!.y);
});

test("sub-path aliases 308 to the section anchor", async ({ request }) => {
  for (const [sub, hash] of [
    ["issues", "ideas"],
    ["actions", "how-it-works"],
    ["releases", "milestones"],
  ]) {
    const res = await request.get(`/work/kisan-saathi/${sub}`, {
      maxRedirects: 0,
    });
    expect(res.status(), sub).toBe(308);
    expect(res.headers()["location"], sub).toMatch(
      new RegExp(`/work/kisan-saathi#${hash}$`),
    );
  }
});

for (const slug of ["kisan-saathi", "bim-automation-suite", "groww-autotrader"])
  test(`axe is clean on /work/${slug}`, async ({ page }) => {
    await page.goto(`/work/${slug}`);
    await axeClean(page);
  });

test("repo pages log no console errors", async ({ page }) => {
  const errors = collectConsoleErrors(page);
  for (const slug of [
    "kisan-saathi",
    "bim-automation-suite",
    "knowai",
    "trumpyard",
  ]) {
    await page.goto(`/work/${slug}`);
    await page.waitForLoadState("networkidle");
  }
  expect(errors).toEqual([]);
});

for (const slug of ["kisan-saathi", "bim-automation-suite", "groww-autotrader"])
  test(`no page-level horizontal overflow on /work/${slug}`, async ({
    page,
  }) => {
    await page.goto(`/work/${slug}`);
    await noOverflow(page, WIDTHS);
    // 200% text zoom at 768 px.
    await page.setViewportSize({ width: 768, height: 900 });
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
    });
    await noOverflow(page, [768]);
  });
