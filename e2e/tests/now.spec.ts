import { expect, test } from "@playwright/test";
import { boardColumns } from "../../src/lib/board.ts";
import { axeClean, collectConsoleErrors, noOverflow } from "./helpers.ts";

test("three columns with headings in order, each card link resolves", async ({
  page,
  request,
}) => {
  await page.goto("/now");
  const heads = await page.locator(".now-board .board-col h2").allTextContents();
  expect(heads.map((h) => h.replace(/\d+$/, "").trim())).toEqual([
    "To do",
    "In progress",
    "Done",
  ]);
  const cols = boardColumns();
  const counts = await page
    .locator(".now-board .board-col")
    .evaluateAll((els) => els.map((e) => e.querySelectorAll("li").length));
  expect(counts).toEqual(cols.map((c) => c.items.length));
  const hrefs = await page
    .locator(".bcard[href]")
    .evaluateAll((els) => [
      ...new Set(els.map((e) => e.getAttribute("href")!)),
    ]);
  expect(hrefs.length).toBeGreaterThan(0);
  for (const href of hrefs)
    expect((await request.get(href)).status(), href).toBe(200);
});

test("a card for a project with a disclaimer shows it under the title", async ({
  page,
}) => {
  await page.goto("/now");
  const card = page.locator('.bcard[href="/work/groww-autotrader"]');
  await expect(card.locator(".bc-note")).toContainText("Not financial advice");
  for (const it of boardColumns().flatMap((c) => c.items))
    if (it.disclaimer)
      await expect(
        page.locator(".bcard", { hasText: it.title }).first(),
      ).toContainText(it.disclaimer);
});

test("axe, console and overflow", async ({ page }) => {
  const errors = collectConsoleErrors(page);
  await page.goto("/now");
  await page.waitForLoadState("networkidle");
  await axeClean(page);
  await noOverflow(page, [360, 390, 768, 1013, 1440]);
  await page.setViewportSize({ width: 768, height: 900 });
  await page.addStyleTag({ content: "html{font-size:200%}" });
  await noOverflow(page, [768]);
  expect(errors).toEqual([]);
});
