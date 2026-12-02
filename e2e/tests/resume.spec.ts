import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { profile } from "../../content/site.ts";
import { axeClean, collectConsoleErrors, noOverflow } from "./helpers.ts";

const raw = (page: Page) => page.locator("#resume-raw");
const sheet = (page: Page) => page.locator("article.rd");
const show = (page: Page, view: "preview" | "plain") =>
  page.locator(`label[for="rs-${view}"]`).click();

test("Plain text shows resume.md with the phone and email", async ({
  page,
}) => {
  await page.goto("/resume");
  await expect(sheet(page)).toBeVisible();
  await expect(raw(page)).toBeHidden();
  // the Preview carries the same lines, the phone as a tel link
  await expect(
    sheet(page).locator(`a[href="${profile.phone.tel}"]`),
  ).toHaveText(profile.phone.display);

  await show(page, "plain");
  await expect(raw(page)).toBeVisible();
  await expect(sheet(page)).toBeHidden();
  const text = await raw(page).innerText();
  expect(text.startsWith("# Mayank Narayan")).toBe(true);
  expect(text).toContain(profile.phone.display);
  expect(text).toContain(profile.email);

  // Copy belongs to the raw view only
  await expect(page.getByRole("button", { name: "Copy" })).toBeVisible();
  await show(page, "preview");
  await expect(page.getByRole("button", { name: "Copy" })).toBeHidden();
});

test("print hides the chrome and fits one A4 page", async ({ page }, info) => {
  test.skip(
    info.project.name !== "desktop",
    "print is checked once, on desktop",
  );
  await page.goto("/resume");
  // even with Plain text chosen, the Preview is what prints
  await show(page, "plain");
  await page.emulateMedia({ media: "print" });
  for (const chrome of [
    "header.hdr",
    "footer.site-foot",
    ".rs .page-head",
    ".rs-bar",
    "#resume-raw",
  ])
    await expect(page.locator(chrome), chrome).toBeHidden();
  await expect(sheet(page)).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const pdf = await page.pdf({ format: "A4" });
  const pages = pdf.toString("latin1").match(/\/Type\s*\/Page(?!s)/g) ?? [];
  expect(pages).toHaveLength(1);
});

test("Download PDF links to the hosted print, named and sized", async ({
  page,
}) => {
  const pdf = profile.resumePdf;
  await page.goto("/resume");
  const link = page.getByRole("link", { name: /^Download PDF \(\d+ (KB|MB)\)$/ });
  await expect(link).toBeVisible();
  await expect(link).toHaveAttribute("href", pdf.href);
  await expect(link).toHaveAttribute("download", pdf.filename);
  // the accessible name is the visible text
  expect(await link.innerText()).toBe(
    await link.evaluate((a) => a.textContent?.trim() ?? ""),
  );
  // the only download control, and no button pretends to be one
  await expect(page.locator('a[download], a[href*=".pdf"]')).toHaveCount(1);
  await expect(page.getByRole("button", { name: /download|pdf/i })).toHaveCount(
    0,
  );
});

test.describe("without JS", () => {
  test.use({ javaScriptEnabled: false });

  test("Print and Copy stay hidden and both views still switch", async ({
    page,
  }) => {
    await page.goto("/resume");
    await expect(page.getByRole("button", { name: "Print" })).toBeHidden();
    await expect(
      page.getByRole("link", { name: /^Download PDF/ }),
    ).toHaveAttribute("href", profile.resumePdf.href);
    await show(page, "plain");
    await expect(raw(page)).toBeVisible();
    await expect(page.getByRole("button", { name: "Copy" })).toBeHidden();
  });
});

test("axe clean in both views, no console errors, no overflow", async ({
  page,
}) => {
  const errors = collectConsoleErrors(page);
  await page.goto("/resume");
  await page.waitForLoadState("networkidle");
  await axeClean(page);
  await noOverflow(page, [360, 390, 768, 1013, 1440]);
  await show(page, "plain");
  await axeClean(page);
  await noOverflow(page, [360, 390, 768, 1013, 1440]);
  await page.setViewportSize({ width: 768, height: 900 });
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  await noOverflow(page, [768]);
  expect(errors).toEqual([]);
});
