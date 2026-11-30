import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { copy } from "../../content/site.ts";
import { tour } from "../../content/tour.ts";
import { axeClean, collectConsoleErrors } from "./helpers.ts";

const sheet = (page: Page) => page.locator("article.sheet");
const banner = (page: Page) => page.locator(".banner");
const keynote = (page: Page, n: number) =>
  page.locator(`[data-js-keynote="${n}"]`);
const noteFor = (page: Page, anchorId: string) =>
  page.locator(`#note-${anchorId}`);

/** The one-liners a visitor can see right now. */
async function visibleQuips(page: Page): Promise<string[]> {
  const out: string[] = [];
  for (const li of await sheet(page).locator(".quips li").all())
    if (await li.isVisible()) out.push((await li.innerText()).trim());
  return out;
}

test("one strike and one highlight in the sheet", async ({ page }) => {
  await page.goto("/");
  const s = sheet(page);
  await expect(s.locator(".strike")).toHaveCount(1);
  await expect(s.locator(".strike")).toHaveText(copy.heroB.strike);
  await expect(s.locator(".hl")).toHaveCount(1);
  await expect(s.locator(".hl")).toHaveText(copy.heroB.highlight);
  // the marks sit inside the headline, which still reads as one sentence
  await expect(s.getByRole("heading", { level: 2 })).toHaveText(
    copy.heroB.title,
  );
  await expect(s.locator(".lead b")).toHaveText(copy.heroB.from);
});

test("exactly one visible one-liner, the same after a reload in the same context", async ({
  page,
}) => {
  await page.goto("/");
  await expect(sheet(page).locator(".quips li")).toHaveCount(
    copy.heroB.quips.length,
  );
  const first = await visibleQuips(page);
  expect(first).toHaveLength(1);
  expect(copy.heroB.quips).toContain(first[0]);
  await page.reload();
  expect(await visibleQuips(page)).toEqual(first);
});

test("every one-liner gives the commit line the same height", async ({
  page,
}) => {
  await page.goto("/");
  const line = sheet(page).locator(".commit");
  const heights = new Set<number>();
  for (let k = 0; k < copy.heroB.quips.length; k++) {
    await page.evaluate(
      (i) => document.documentElement.setAttribute("data-quip", String(i)),
      k,
    );
    expect(await visibleQuips(page)).toEqual([copy.heroB.quips[k]]);
    heights.add(
      await line.evaluate((el) =>
        Math.round(el.getBoundingClientRect().height),
      ),
    );
  }
  expect([...heights]).toHaveLength(1);
});

test.describe("without JS", () => {
  test.use({ javaScriptEnabled: false });

  test("the first one-liner shows, and the banner and keynotes stay out", async ({
    page,
  }) => {
    await page.goto("/");
    expect(await visibleQuips(page)).toEqual([copy.heroB.quips[0]]);
    await expect(banner(page)).toBeHidden();
    await expect(keynote(page, 1)).toBeHidden();
    await expect(page.locator("[data-js-notes]")).toBeHidden();
    await expect(sheet(page).getByRole("heading", { level: 2 })).toBeVisible();
  });
});

test("I'll explore survives a reload", async ({ page }) => {
  await page.goto("/");
  await expect(banner(page)).toBeVisible();
  await expect(banner(page)).toContainText(copy.banner.lead);
  await banner(page).getByRole("button", { name: copy.banner.no }).click();
  await expect(banner(page)).toBeHidden();
  // focus lands on the Notes button, where the tour can still be started
  await expect(page.locator("[data-js-notes]")).toBeFocused();
  await page.reload();
  await expect(banner(page)).toBeHidden();
  await expect(page.locator("html")).toHaveAttribute("data-banner", "off");
});

test('"Show me around" opens note 1 and the header reads "1 of 4 read"', async ({
  page,
}) => {
  await page.goto("/");
  await banner(page).getByRole("button", { name: copy.banner.yes }).click();
  await expect(banner(page)).toBeHidden();
  const toggle = page.locator("[data-js-notes]");
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("[data-js-notes-count]")).toHaveText("1 of 4 read");
  expect(tour).toHaveLength(4);
  await expect(keynote(page, 1)).toHaveAttribute("aria-expanded", "true");
  await expect(keynote(page, 1)).toBeFocused();
  const slip = noteFor(page, tour[0].anchorId);
  await expect(slip).toBeVisible();
  await expect(slip).toBeInViewport();
  await expect(slip).toContainText(tour[0].body);
  await expect(slip).toContainText("— Mayank");
  // screen readers hear the note and the count through the header's status line, and can browse to it by heading
  const status = page.locator("[data-js-notes-status]");
  await expect(status).toHaveAttribute("role", "status");
  await expect(status).toHaveText(`${tour[0].body} 1 of 4 read.`);
  await expect(slip.getByRole("heading", { level: 3 })).toHaveText(
    `Note from Mayank, about ${tour[0].about}`,
  );
  await expect(keynote(page, 1)).toHaveAttribute(
    "aria-controls",
    `note-${tour[0].anchorId}`,
  );
});

test("Esc closes it and focuses keynote 1", async ({ page }) => {
  await page.goto("/");
  await banner(page).getByRole("button", { name: copy.banner.yes }).click();
  const slip = noteFor(page, tour[0].anchorId);
  await expect(slip).toBeVisible();
  // move focus off the keynote: to the page itself
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await page.keyboard.press("Escape");
  await expect(slip).toBeHidden();
  await expect(keynote(page, 1)).toHaveAttribute("aria-expanded", "false");
  await expect(keynote(page, 1)).toBeFocused();
  await expect(page.locator("[data-js-notes-status]")).toHaveText("");
  // the count keeps what was read; the notes stay on
  await expect(page.locator("[data-js-notes-count]")).toHaveText("1 of 4 read");
  await expect(keynote(page, 1)).toBeVisible();
});

test("the header toggle shows and hides the keynotes, and off closes every note", async ({
  page,
}) => {
  await page.goto("/");
  const toggle = page.locator("[data-js-notes]");
  await expect(keynote(page, 1)).toBeHidden();
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await keynote(page, 1).click();
  await expect(noteFor(page, tour[0].anchorId)).toBeVisible();
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await expect(noteFor(page, tour[0].anchorId)).toBeHidden();
  await expect(keynote(page, 1)).toBeHidden();
});

test("turning the notes off from a focused keynote hands focus to the Notes button", async ({
  page,
}) => {
  await page.goto("/");
  const toggle = page.locator("[data-js-notes]");
  await toggle.click();
  await keynote(page, 1).focus();
  await expect(keynote(page, 1)).toBeFocused();
  // a click that does not move focus (Safari never focuses a clicked button), so the keynote still has it
  await toggle.dispatchEvent("click");
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await expect(keynote(page, 1)).toBeHidden();
  await expect(toggle).toBeFocused();
});

test('the README text has no "by day"', async ({ page }) => {
  await page.goto("/");
  const text = await sheet(page).innerText();
  expect(text).not.toMatch(/by day/i);
  expect(text).toContain(copy.heroB.body);
  expect(text).toContain(copy.heroB.from);
  await expect(
    sheet(page)
      .getByRole("navigation", { name: "Where to start" })
      .locator("a"),
  ).toHaveCount(copy.start.links.length);
});

test("axe is clean with a note open", async ({ page }) => {
  await page.goto("/");
  await page.locator("[data-js-notes]").click();
  await keynote(page, 1).click();
  await expect(noteFor(page, tour[0].anchorId)).toBeVisible();
  await axeClean(page);
});

test("banner and notes work when storage throws", async ({ page }) => {
  await page.addInitScript(() => {
    for (const name of ["localStorage", "sessionStorage"])
      Object.defineProperty(window, name, {
        get() {
          throw new Error("storage blocked");
        },
      });
  });
  const errors = collectConsoleErrors(page);
  await page.goto("/");
  expect(await visibleQuips(page)).toHaveLength(1);
  await banner(page).getByRole("button", { name: copy.banner.yes }).click();
  await expect(noteFor(page, tour[0].anchorId)).toBeVisible();
  await expect(banner(page)).toBeHidden();
  expect(errors).toEqual([]);
});
