import { expect, test, type Page } from "@playwright/test";
import { button, openEditor, resetStore, saved, saveNow } from "./helpers/browser";

test.beforeEach(resetStore);

const plain = (page: Page) => page.getByRole("dialog", { name: "Theme" }).getByRole("group", { name: "Plain", exact: true });
const cssVariable = (page: Page, name: string) =>
  page.frameLocator("#preview-frame").locator("html").evaluate((element, variable) => getComputedStyle(element).getPropertyValue(variable).trim(), name);

async function openTheme(page: Page) {
  await button(page, "Theme").click();
  await expect(page.getByRole("dialog", { name: "Theme" })).toBeVisible();
}

test("a colour change reaches the preview at once, and the saved store", async ({ page }) => {
  await openEditor(page);
  await openTheme(page);
  await plain(page).getByRole("textbox", { name: "Accent", exact: true }).fill("#2255aa");
  await plain(page).getByRole("textbox", { name: "Accent", exact: true }).blur();
  await expect.poll(() => cssVariable(page, "--color-accent")).toBe("#2255aa");
  await page.getByRole("dialog", { name: "Theme" }).getByRole("button", { name: "Close" }).click();
  await saveNow(page);
  expect((await saved("theme.json")).schemes.plain.accent).toBe("#2255aa");
  await page.goto("/");
  const accent = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--color-accent").trim());
  expect(accent).toBe("#2255aa");
});

test("a low contrast warns in words, and the change is still saved", async ({ page }) => {
  await openEditor(page);
  await openTheme(page);
  const text = plain(page).getByRole("textbox", { name: "Text", exact: true });
  await text.fill("#dddddd");
  await text.blur();
  await expect(page.getByRole("dialog", { name: "Theme" }).getByText("Below 4.5 to 1", { exact: false }).first()).toBeVisible();
  await page.getByRole("dialog", { name: "Theme" }).getByRole("button", { name: "Close" }).click();
  await saveNow(page);
  expect((await saved("theme.json")).schemes.plain.text).toBe("#dddddd");
});

test("sizes that must be whole refuse a decimal, and heading weight reaches headings", async ({ page }) => {
  await openEditor(page);
  await openTheme(page);
  const dialog = page.getByRole("dialog", { name: "Theme" });
  const width = dialog.getByRole("spinbutton", { name: "Page width (pixels)" });
  await width.fill("1200.5");
  await width.blur();
  await expect(width).toHaveValue("1200");
  await dialog.getByLabel("Heading weight").selectOption("700");
  await expect.poll(() => page.frameLocator("#preview-frame").locator("[data-block=heading]").first().evaluate((element) => getComputedStyle(element).fontWeight)).toBe("700");
});

test("Escape in the photo library leaves the Theme screen open", async ({ page }) => {
  await openEditor(page);
  await openTheme(page);
  await page.getByRole("dialog", { name: "Theme" }).getByRole("button", { name: "Photos in this store" }).first().click();
  await expect(page.getByRole("dialog", { name: "Photos in this store" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Photos in this store" })).toHaveCount(0);
  await expect(page.getByRole("dialog", { name: "Theme" })).toBeVisible();
  await page.getByRole("dialog", { name: "Theme" }).locator("input[type=file]").first().dispatchEvent("cancel", { bubbles: true });
  await expect(page.getByRole("dialog", { name: "Theme" })).toBeVisible();
});

test("back to the original theme restores the starting colours", async ({ page }) => {
  await openEditor(page);
  await openTheme(page);
  const accent = plain(page).getByRole("textbox", { name: "Accent", exact: true });
  await accent.fill("#2255aa");
  await accent.blur();
  await page.getByRole("dialog", { name: "Theme" }).getByRole("button", { name: "Back to the original theme" }).click();
  await expect.poll(() => cssVariable(page, "--color-accent")).toBe("#8a4b20");
});

test("the store loads only its own address, and at most two font families", async ({ page }) => {
  const urls: string[] = [];
  page.on("request", (request) => urls.push(request.url()));
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  const hosts = new Set(urls.map((url) => new URL(url).host));
  expect([...hosts]).toEqual([new URL(page.url()).host]);
  const families = new Set(urls.map((url) => new URL(url).pathname).filter((path) => path.startsWith("/fonts/")).map((path) => path.split("/")[2]));
  expect(families.size).toBeLessThanOrEqual(2);
});
