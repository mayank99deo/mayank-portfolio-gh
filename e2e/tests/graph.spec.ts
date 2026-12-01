import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { copy } from "../../content/site.ts";
import { tour } from "../../content/tour.ts";
import { feedYears, graphYears, listRows } from "../../src/lib/career.ts";
import { istToday } from "../../src/lib/graph.ts";
import { axeClean, layoutShift, watchShift } from "./helpers.ts";

// The resistor-coded career graph, Month by month and the up line (design v3 §5.10, §5.11, §5.13, §6.2, §6.3;
// riz-frontend §3.1). The site is prerendered, so "today" is the build's calendar day in India; CI builds and tests on
// the same run, so the test's own IST day names the same year.
const TODAY = istToday(new Date());
const YEARS = graphYears(TODAY);
const NEWEST = YEARS[0];
const FEED = feedYears(TODAY);

const grid = (page: Page) => page.locator("#cg");
const tip = (page: Page) => page.locator("#cg-tip");
const title = (page: Page) => page.locator("#cg-title");
const todayCell = (page: Page) => page.locator('#cg td[aria-current="date"]');
const yearButton = (page: Page, name: string) =>
  page.getByRole("group", { name: "Year" }).getByRole("button", { name, exact: true });
/** Text of each matching element that is shown (locator calls only, so it also works with JS off). */
async function visibleTexts(page: Page, selector: string): Promise<string[]> {
  const out: string[] = [];
  for (const el of await page.locator(selector).all())
    if (await el.isVisible()) out.push(((await el.textContent()) ?? "").trim());
  return out;
}
/** The focused cell as [row, column], with column 0 for the first week. */
const focusedAt = (page: Page) =>
  page.evaluate(() => {
    const td = document.activeElement as HTMLTableCellElement | null;
    if (!td?.closest("#cg") || td.tagName !== "TD") return null;
    return [(td.parentElement as HTMLTableRowElement).sectionRowIndex, td.cellIndex - 1];
  });

/** The graph island has hydrated: focusing today's cell shows the tooltip. */
async function graphReady(page: Page): Promise<void> {
  await expect(async () => {
    await todayCell(page).focus();
    await expect(tip(page)).toBeVisible({ timeout: 500 });
  }).toPass();
}

test("the heading names the newest year, the grid is 54 × 7 and one tab stop", async ({ page }) => {
  await page.goto("/");
  await expect(title(page)).toHaveText(`What I had running in ${NEWEST}`);
  await expect(page.getByRole("heading", { level: 2, name: `What I had running in ${NEWEST}` })).toBeVisible();
  await expect(grid(page).locator('tbody td[role="gridcell"]')).toHaveCount(378);
  await expect(grid(page).locator("tbody tr")).toHaveCount(7);
  await expect(grid(page).locator('td[tabindex="0"]')).toHaveCount(1);
  await expect(todayCell(page)).toHaveAttribute("tabindex", "0");
  const live = await grid(page).locator("tbody td[tabindex]").count();
  expect(live).toBeGreaterThan(300);
  // empty days (before 1 January, after today) carry no label and no tab stop
  const empty = grid(page).locator("tbody td:not([tabindex])");
  expect(await empty.count()).toBe(378 - live);
  expect(await empty.evaluateAll((els) => els.filter((e) => e.hasAttribute("aria-label")).length)).toBe(0);

  await graphReady(page);
  // one Tab stop: from the skip link, Tab lands on today, and the next Tab leaves the grid
  await page.locator(".cg-skip").focus();
  await page.keyboard.press("Tab");
  await expect(todayCell(page)).toBeFocused();
  await page.keyboard.press("Tab");
  expect(await page.evaluate(() => !!document.activeElement?.closest("#cg"))).toBe(false);
});

test("arrows, Home/End and PageUp/PageDown move focus, and one cell stays the tab stop", async ({ page }) => {
  await page.goto("/");
  await graphReady(page);
  // start on a day whose four neighbours are all days (any build date), read from the table itself
  const plan = await page.evaluate(() => {
    const rows = (document.getElementById("cg") as HTMLTableElement).tBodies[0].rows;
    const live = (y: number, x: number) => !!rows[y]?.cells[x + 1]?.hasAttribute("tabindex");
    let at: number[] | null = null;
    for (let x = 53; x >= 1 && !at; x--)
      for (let y = 1; y < 6 && !at; y++)
        if (live(y, x) && live(y - 1, x) && live(y + 1, x) && live(y, x - 1) && live(y, x + 1)) at = [y, x];
    if (!at) return null;
    const [r, c] = at;
    const xs = [...Array(54).keys()].filter((x) => live(r, x));
    const ys = [...Array(7).keys()].filter((y) => live(y, xs[xs.length - 1]));
    return { r, c, rowFirst: xs[0], rowLast: xs[xs.length - 1], colTop: ys[0], colBottom: ys[ys.length - 1] };
  });
  expect(plan).not.toBeNull();
  const { r, c, rowFirst, rowLast, colTop, colBottom } = plan!;
  await page.locator(`#cg tbody tr:nth-child(${r + 1}) td:nth-of-type(${c + 1})`).focus();
  expect(await focusedAt(page)).toEqual([r, c]);
  await expect(grid(page).locator('td[tabindex="0"]')).toHaveCount(1);

  await page.keyboard.press("ArrowLeft");
  expect(await focusedAt(page)).toEqual([r, c - 1]);
  await page.keyboard.press("ArrowRight");
  expect(await focusedAt(page)).toEqual([r, c]);
  await page.keyboard.press("ArrowUp");
  expect(await focusedAt(page)).toEqual([r - 1, c]);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  expect(await focusedAt(page)).toEqual([r + 1, c]);
  await page.keyboard.press("ArrowUp");

  await page.keyboard.press("Home");
  expect(await focusedAt(page)).toEqual([r, rowFirst]);
  await page.keyboard.press("End");
  expect(await focusedAt(page)).toEqual([r, rowLast]);
  await page.keyboard.press("PageUp");
  expect(await focusedAt(page)).toEqual([colTop, rowLast]);
  await page.keyboard.press("PageDown");
  expect(await focusedAt(page)).toEqual([colBottom, rowLast]);
  expect(colBottom).toBeGreaterThan(colTop);

  // Ctrl+Home: 1 January; Ctrl+End: today
  await page.keyboard.press("Control+Home");
  const jan1 = new Date(Date.UTC(NEWEST, 0, 1)).toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" });
  await expect(page.locator("#cg td:focus")).toHaveAttribute("aria-label", new RegExp(`^${jan1} 1 January ${NEWEST}`));
  await page.keyboard.press("Control+End");
  await expect(todayCell(page)).toBeFocused();

  // roving tab stop: exactly one, and it is the focused cell
  await page.keyboard.press("ArrowLeft");
  await expect(grid(page).locator('td[tabindex="0"]')).toHaveCount(1);
  await expect(grid(page).locator('td[tabindex="0"]')).toBeFocused();
});

test("focus shows the tooltip with the cell's label and one lit band; Esc hides both and keeps focus", async ({
  page,
}) => {
  await page.goto("/");
  await graphReady(page);
  const cell = todayCell(page);
  const label = (await cell.getAttribute("aria-label")) ?? "";
  expect(label).toMatch(/running/);
  await expect(tip(page)).toHaveText(label);
  await expect(tip(page)).toHaveAttribute("aria-hidden", "true");
  const on = page.locator(".resistor .band.on");
  await expect(on).toHaveCount(1);
  const level = await cell.getAttribute("data-l");
  expect(await on.getAttribute("data-js-band")).toBe(level);

  await page.keyboard.press("Escape");
  await expect(tip(page)).toBeHidden();
  await expect(on).toHaveCount(0);
  await expect(cell).toBeFocused();
});

test(`"${YEARS[1]}" switches the heading, the grid and the feed; "Earlier" shows the school entries`, async ({
  page,
}) => {
  const prev = YEARS[1];
  await page.goto("/");
  await graphReady(page);
  await yearButton(page, String(prev)).click();
  await expect(yearButton(page, String(prev))).toHaveAttribute("aria-pressed", "true");
  await expect(yearButton(page, String(NEWEST))).toHaveAttribute("aria-pressed", "false");
  await expect(title(page)).toHaveText(`What I had running in ${prev}`);
  await expect(page.locator("[data-js-cg-status]")).toHaveText(`What I had running in ${prev}`);
  // the grid now holds that year: 31 December is the tab stop, and no day is "today"
  await expect(grid(page).locator('td[tabindex="0"]')).toHaveAttribute(
    "aria-label",
    new RegExp(`^\\w+ 31 December ${prev}`),
  );
  await expect(todayCell(page)).toHaveCount(0);

  const want = FEED.find((f) => f.year === prev);
  expect(want?.groups.length).toBeGreaterThan(0);
  expect(await visibleTexts(page, "#feed .month")).toEqual(want?.groups.map((g) => g.heading));
  const events = want?.groups.flatMap((g) => g.entries.map((e) => e.text)) ?? [];
  const shown = await page.locator("#feed .event").evaluateAll((els) =>
    els
      .filter((e) => (e as HTMLElement).offsetParent !== null)
      .map((e) => (e.textContent ?? "").replace(e.querySelector("time")?.textContent ?? "", "").trim()),
  );
  expect(shown).toEqual(events);

  await yearButton(page, "Earlier").click();
  await expect(title(page)).toHaveText(`Before ${YEARS[YEARS.length - 1]}`);
  await expect(page.locator(".cg-scroll")).toBeHidden();
  await expect(page.locator("#cg-list")).toBeVisible();
  const school = FEED.find((f) => f.year === "earlier")?.groups.flatMap((g) => g.entries) ?? [];
  expect(school).toHaveLength(4);
  expect(await visibleTexts(page, "#cg-list tbody tr td:first-child")).toEqual(school.map((e) => e.text));
  // each school entry names its year, since no heading does
  for (const e of school) expect(e.dateLabel).toMatch(/\d{4}|–\d\d$/);
  expect(await visibleTexts(page, "#feed .event time")).toEqual(school.map((e) => e.dateLabel));
});

test("?track=create recedes the other tracks' events and colours the cells by Create", async ({ page }) => {
  await page.goto("/?track=create");
  const off = page.locator('#feed .event[data-t]:not([data-t~="create"])').first();
  const onTrack = page.locator('#feed .event[data-t~="create"]').first();
  await expect(off).toBeVisible();
  await expect(onTrack).toBeVisible();
  const colour = (l: typeof off) => l.evaluate((e) => getComputedStyle(e).color);
  const subtle = await page.evaluate(() => {
    const p = document.createElement("p");
    p.style.color = "var(--color-text-subtle)";
    document.body.append(p);
    const c = getComputedStyle(p).color;
    p.remove();
    return c;
  });
  expect(await colour(off)).toBe(subtle);
  expect(await colour(onTrack)).not.toBe(subtle);
  // cells whose Create level differs from their overall level are painted by the Create level
  const pairs = await page.locator("#cg td[data-lc]").evaluateAll((els) =>
    els
      .filter((e) => (e as HTMLElement).dataset.lc !== (e as HTMLElement).dataset.l)
      .map((e) => {
        const probe = document.createElement("i");
        probe.style.backgroundColor = `var(--color-r${(e as HTMLElement).dataset.lc})`;
        document.body.append(probe);
        const want = getComputedStyle(probe).backgroundColor;
        probe.remove();
        return [getComputedStyle(e).backgroundColor, want];
      }),
  );
  expect(pairs.length).toBeGreaterThan(10);
  for (const [got, want] of pairs) expect(got).toBe(want);
  // once hydrated, each of those cells' labels counts only Create, like its colour (the server wrote the All counts)
  await expect
    .poll(() =>
      page.locator("#cg td[data-lc]").evaluateAll((els) =>
        els
          .filter((e) => (e as HTMLElement).dataset.lc !== (e as HTMLElement).dataset.l)
          .filter((e) => {
            const label = e.getAttribute("aria-label") ?? "";
            const n = /Nothing running/.test(label) ? 0 : Number(/\. (\d+) things? running/.exec(label)?.[1]);
            return Math.min(n, 4) !== Number((e as HTMLElement).dataset.lc);
          }).length,
      ),
    )
    .toBe(0);
});

test("a shared ?track= link and scrolling to the graph do not shift the page", async ({ page }) => {
  await watchShift(page);
  await page.goto("/?track=automate");
  await page.waitForLoadState("networkidle");
  await page.locator("#graph").scrollIntoViewIfNeeded();
  await page.locator("#feed .upline").scrollIntoViewIfNeeded();
  expect(await layoutShift(page)).toBeLessThanOrEqual(0.01);
});

test("at 390 the graph's scroller opens at its newest weeks", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const scroller = page.locator(".cg-scroll");
  const m = await scroller.evaluate((s) => ({
    left: s.scrollLeft,
    overflow: s.scrollWidth - s.clientWidth,
  }));
  expect(m.overflow).toBeGreaterThan(100);
  expect(Math.abs(m.left)).toBeLessThanOrEqual(1);
  // today's cell is inside the scroller's visible box
  const [cell, box] = await Promise.all([
    todayCell(page).boundingBox(),
    scroller.boundingBox(),
  ]);
  expect(cell && box).toBeTruthy();
  expect(cell!.x).toBeGreaterThanOrEqual(box!.x);
  expect(cell!.x + cell!.width).toBeLessThanOrEqual(box!.x + box!.width);
});

test("the boards read Deoghar, Mesra, Bangalore in order, in English only", async ({ page }) => {
  await page.goto("/");
  const boards = page.locator(".upline .board");
  await expect(boards).toHaveText(["Deoghar", "Mesra", "Bangalore"]);
  await expect(boards).toHaveText(copy.upline.map((s) => s.en));
  await expect(page.locator('[lang="hi"]')).toHaveCount(0);
  await expect(page.locator(".upline small b")).toHaveText(copy.upline.map((s) => s.place));
  await expect(page.getByRole("heading", { level: 3, name: "Where I've been" })).toHaveCount(1);
  await expect(page.getByRole("link", { name: "How I got here" })).toHaveAttribute("href", "/about");
});

test("notes 3 and 4 sit on the graph and Month by month, so the header can read 4 of 4", async ({ page }) => {
  await page.goto("/");
  const toggle = page.locator("[data-js-notes]");
  await expect(async () => {
    if ((await toggle.getAttribute("aria-pressed")) !== "true") await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "true", { timeout: 500 });
  }).toPass();
  for (const n of [1, 2, 3, 4]) await page.locator(`[data-js-keynote="${n}"]`).click();
  await expect(page.locator("[data-js-notes-count]")).toHaveText("4 of 4 read");
  await expect(page.locator("#graph #note-graph")).toBeVisible();
  await expect(page.locator("#note-graph p")).toHaveText(tour[2].body);
  await expect(page.locator("#feed #note-feed")).toBeVisible();
  await expect(page.locator("#note-feed p")).toHaveText(tour[3].body);
});

test("axe is clean with the tooltip open and with the list view", async ({ page }) => {
  await page.goto("/");
  await graphReady(page);
  await expect(tip(page)).toBeVisible();
  await axeClean(page, "#graph");
  await axeClean(page, "#feed");
  await page.keyboard.press("Escape");
  const btn = page.getByRole("button", { name: "View as list" });
  await btn.click();
  await expect(page.locator("#cg-list")).toBeVisible();
  await expect(page.locator(".cg-scroll")).toBeHidden();
  await expect(page.getByRole("button", { name: "View as graph" })).toHaveAttribute("aria-controls", "cg-list");
  await axeClean(page, "#graph");
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("the grid has no animation", async ({ page }) => {
    await page.goto("/");
    await expect(grid(page)).toHaveCount(1);
    expect(await grid(page).evaluate((g) => g.getAnimations().length)).toBe(0);
  });
});

test("with motion allowed, the weeks unroll (so the reduced-motion check is not vacuous)", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  expect(await grid(page).evaluate((g) => g.getAnimations().length)).toBe(1);
});

test.describe("without JS", () => {
  test.use({ javaScriptEnabled: false });
  test(`the list view and the ${YEARS[1]} feed are visible`, async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#cg-list")).toBeVisible();
    const rows = listRows(TODAY);
    expect(rows.length).toBeGreaterThan(4);
    expect(await visibleTexts(page, "#cg-list tbody tr td:first-child")).toEqual(rows.map((r) => r.text));
    await expect(page.locator(`#feed .feed-year[data-y="${YEARS[1]}"]`)).toBeVisible();
    await expect(page.locator(`#feed .feed-year[data-y="earlier"]`)).toBeVisible();
    await expect(grid(page)).toBeVisible();
    await expect(page.locator(".cg-years")).toBeHidden();
    await expect(page.locator(".cg-listbtn")).toBeHidden();
  });
});
