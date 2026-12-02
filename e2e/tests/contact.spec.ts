import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { pages } from "../../content/pages.ts";
import { copy, profile } from "../../content/site.ts";
import { mailtoHref } from "../../src/lib/contact.ts";
import { axeClean, collectConsoleErrors, noOverflow } from "./helpers.ts";

// The address is joined at runtime, so no address other than the public one sits in the repo (guard G15).
const VISITOR = {
  title: "A small build idea",
  body: "Hi Mayank,\nCould we build a simple order page together?",
  name: "Ada Quill",
  email: ["ada", "@", "example.test"].join(""),
};

const field = (page: Page, label: string) =>
  page.getByLabel(label, { exact: true });
const submit = (page: Page) =>
  page.locator(".ct-form").getByRole("button", { name: "Continue in email" });
const card = (page: Page) => page.locator(".ct-card");

/** Fills every field and picks "Collaborate"; works with or without JS. */
async function fill(page: Page) {
  await field(page, "Title").fill(VISITOR.title);
  await page.locator("label.ct-opt", { hasText: "Collaborate" }).click();
  await field(page, "Message").fill(VISITOR.body);
  await field(page, "Name").fill(VISITOR.name);
  await field(page, "Email").fill(VISITOR.email);
}

async function expectKept(page: Page) {
  await expect(field(page, "Title")).toHaveValue(VISITOR.title);
  await expect(field(page, "Message")).toHaveValue(VISITOR.body);
  await expect(field(page, "Name")).toHaveValue(VISITOR.name);
  await expect(field(page, "Email")).toHaveValue(VISITOR.email);
  await expect(page.getByRole("radio", { name: /^Collaborate/ })).toBeChecked();
}

/** True when a URL carries any of the visitor's values. */
function carriesValues(url: string): boolean {
  const u = decodeURIComponent(url.replace(/\+/g, " "));
  return Object.values(VISITOR).some((v) =>
    v.split("\n").some((line) => u.includes(line)),
  );
}

test("the Home draft arrives in the body and never in the URL", async ({
  page,
}) => {
  const text = "Hi Mayank,\nA question about your pyRevit tools.";
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.locator("#write-msg").fill(text);
  await page.getByRole("button", { name: copy.composer.button }).click();
  await page.waitForURL("**/contact");
  expect(new URL(page.url()).search).toBe("");
  expect(page.url()).not.toContain("pyRevit");
  await expect(field(page, "Message")).toHaveValue(text);
});

test("an empty submit marks each field and focuses the first", async ({
  page,
}) => {
  await page.goto("/contact");
  await page.waitForLoadState("networkidle");
  await submit(page).click();
  for (const label of ["Title", "Message", "Name", "Email"])
    await expect(field(page, label), label).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  await expect(page.locator(".ct-err")).toHaveCount(4);
  await expect(field(page, "Title")).toBeFocused();
});

test("a fallback keeps every field and offers the mailto card", async ({
  page,
}) => {
  await page.goto("/contact");
  await page.waitForLoadState("networkidle");
  // CI has no database env: the form is in email mode
  await expect(submit(page)).toBeVisible();
  await fill(page);
  await submit(page).click();
  await expect(card(page)).toBeVisible();
  await expect(card(page)).toContainText(pages.contact.fallback);
  await expectKept(page);
  const mail = card(page).getByRole("link", { name: "Email me" });
  await expect(mail).toHaveAttribute("href", mailtoHref(profile.email));
  expect(carriesValues((await mail.getAttribute("href")) ?? "")).toBe(false);
  await expect(
    card(page).getByRole("button", { name: "Copy message" }),
  ).toBeVisible();
});

test.describe("without JS", () => {
  test.use({ javaScriptEnabled: false });

  test("with JS off, submitting shows the mailto card", async ({ page }) => {
    await page.goto("/contact");
    // Write/Preview and Copy message need JS
    await expect(page.locator("[data-js-mode]")).toBeHidden();
    await fill(page);
    await submit(page).click();
    await expect(card(page)).toBeVisible();
    expect(new URL(page.url()).search).toBe("");
    await expectKept(page);
    await expect(
      card(page).getByRole("link", { name: "Email me" }),
    ).toHaveAttribute("href", mailtoHref(profile.email));
    await expect(
      page.getByRole("button", { name: "Copy message" }),
    ).toBeHidden();
  });
});

test("the honeypot is out of the tab order and the accessibility tree", async ({
  page,
}) => {
  await page.goto("/contact");
  const hp = page.locator('input[name="website"]');
  await expect(hp).toHaveAttribute("tabindex", "-1");
  await expect(hp).toHaveAttribute("autocomplete", "off");
  expect(await hp.evaluate((el) => !!el.closest('[aria-hidden="true"]'))).toBe(
    true,
  );
  await expect(page.getByRole("textbox", { name: "Website" })).toHaveCount(0);
  // tabbing through the whole form never lands on it
  await field(page, "Title").focus();
  for (let i = 0; i < 20; i++) {
    await page.keyboard.press("Tab");
    expect(
      await page.evaluate(
        () => (document.activeElement as HTMLInputElement | null)?.name,
      ),
    ).not.toBe("website");
  }
});

test("the URL never carries form values", async ({ page }) => {
  const urls: string[] = [];
  page.on("request", (r) => urls.push(r.url()));
  await page.goto("/contact");
  await page.waitForLoadState("networkidle");
  await fill(page);
  await submit(page).click();
  await expect(card(page)).toBeVisible();
  expect(new URL(page.url()).search).toBe("");
  expect(urls.filter(carriesValues)).toEqual([]);
});

test("the phone is a tel link", async ({ page }) => {
  await page.goto("/contact");
  const tel = page.locator(".ct-side").getByRole("link", {
    name: profile.phone.display,
  });
  await expect(tel).toHaveAttribute("href", profile.phone.tel);
  await expect(
    page.locator(".ct-side").getByRole("link", { name: profile.email }),
  ).toHaveAttribute("href", `mailto:${profile.email}`);
});

test("axe clean in each state, no console errors, no overflow", async ({
  page,
}) => {
  const errors = collectConsoleErrors(page);
  const widths = [360, 390, 768, 1013, 1440];
  await page.goto("/contact");
  await page.waitForLoadState("networkidle");
  await axeClean(page);
  await noOverflow(page, widths);
  await page.setViewportSize({ width: 1440, height: 900 });
  await submit(page).click();
  await expect(page.locator(".ct-err").first()).toBeVisible();
  await axeClean(page);
  await noOverflow(page, widths);
  await page.setViewportSize({ width: 1440, height: 900 });
  await fill(page);
  await submit(page).click();
  await expect(card(page)).toBeVisible();
  await axeClean(page);
  await noOverflow(page, widths);
  await page.setViewportSize({ width: 768, height: 900 });
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  await noOverflow(page, [768]);
  expect(errors).toEqual([]);
});
