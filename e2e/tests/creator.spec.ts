import { expect, test } from "@playwright/test";
import { pages } from "../../content/pages.ts";
import { axeClean, collectConsoleErrors, noOverflow } from "./helpers.ts";

// /creator, the studio repository (design v3 §5.6, §5.7; spec §3 on creator channels).
test("every Home reel link lands on an element on /creator", async ({
  page,
}) => {
  await page.goto("/");
  const hrefs = await page
    .locator('a[href^="/creator#"]')
    .evaluateAll((els) => els.map((e) => e.getAttribute("href") ?? ""));
  expect(hrefs.length).toBeGreaterThan(0);
  for (const href of new Set(hrefs)) {
    const id = href.split("#")[1];
    await page.goto("/creator");
    await expect(page.locator(`[id="${id}"]`), href).toHaveCount(1);
  }
});

test("the Hinglish line is on /creator and nowhere else", async ({ page }) => {
  await page.goto("/creator");
  await expect(page.getByText(pages.creator.tape)).toBeVisible();
  expect(await page.locator("[lang]").evaluateAll((e) => e.length)).toBe(1); // <html lang> only
  for (const path of ["/", "/work", "/about"]) {
    const res = await page.goto(path);
    expect(res?.status(), path).toBe(200);
    await expect(page.getByText(pages.creator.tape)).toHaveCount(0);
  }
});

test("each channel row keeps its icon beside its name, at every width", async ({
  page,
}) => {
  await page.goto("/creator");
  const rows = page.locator("#channels .ch-list > li");
  expect(await rows.count()).toBeGreaterThan(0);
  for (const width of [360, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const side = await rows.evaluateAll((els) =>
      els.map((li) => {
        const [ico, body] = [...li.children].map((c) =>
          c.getBoundingClientRect(),
        );
        return ico.right <= body.left && ico.top < body.bottom;
      }),
    );
    expect(side, `${width}`).not.toContain(false);
  }
});

test("no iframe before a click", async ({ page }) => {
  await page.goto("/creator");
  await expect(page.locator("iframe")).toHaveCount(0);
  const requests: string[] = [];
  page.on("request", (r) => requests.push(r.url()));
  await page.reload();
  expect(
    requests.filter((u) => /youtube|instagram|ytimg/.test(u)),
  ).toEqual([]);
});

test("section tabs mark the section in view", async ({ page }) => {
  await page.goto("/creator");
  const tabs = page.getByRole("navigation", { name: "Project sections" });
  await expect(tabs.locator('[aria-current="location"]')).toHaveText(/Reels/);
  await page.locator("#film").scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(tabs.locator('[aria-current="location"]')).toHaveText(/Film/);
});

test("the page has its parts, and axe, console and overflow are clean", async ({
  page,
}) => {
  const errors = collectConsoleErrors(page);
  await page.goto("/creator");
  await expect(
    page.getByRole("heading", { level: 1, name: /mayank \/ studio/ }),
  ).toBeVisible();
  for (const id of ["reels", "channels", "how-i-make-reels", "film", "collabs"])
    await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
  await axeClean(page);
  await noOverflow(page, [360, 390, 768, 1013, 1440]);
  await page.setViewportSize({ width: 768, height: 900 });
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  await noOverflow(page, [768]);
  expect(errors).toEqual([]);
});
