import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { button, inPreview, openEditor, resetStore, saved, saveNow, settings, STORE, writeStore } from "./helpers/browser";

test.beforeEach(resetStore);

/** Changes one starter file on disk. The dev server reads content again on each request. */
async function editFile(file: string, change: (json: Record<string, unknown>) => void) {
  const path = `${STORE}/content/${file}`;
  const json = JSON.parse(await readFile(path, "utf8")) as Record<string, unknown>;
  change(json);
  await writeStore(path, `${JSON.stringify(json, null, 2)}\n`);
}

const PAGE = "pages/shipping.json";

async function openLanguages(page: Page) {
  await button(page, "Languages").click();
  await expect(page.getByRole("dialog", { name: "Languages" })).toBeVisible();
  return page.getByRole("dialog", { name: "Languages" });
}

test("the home page goes to English, and says so", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/en\/?$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test("French has its own addresses and its own text", async ({ page }) => {
  await page.goto("/fr/shipping");
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await expect(page).toHaveTitle(/^Livraison/);
});

test("each page names its other languages for search engines", async ({ page }) => {
  await page.goto("/en/shipping");
  await expect(page.locator('head link[rel="alternate"][hreflang="fr"]')).toHaveAttribute("href", /\/fr\/shipping$/);
});

test("the switcher keeps the shopper on the same page", async ({ page }) => {
  await page.goto("/en/shipping");
  await page.locator('nav a[hreflang="fr"]').click();
  await expect(page).toHaveURL(/\/fr\/shipping$/);
  // Each language is named in itself, so its `lang` is true.
  await expect(page.locator('nav a[hreflang="en"]')).toHaveText("English");
});

test("a page without a French title is not offered to search engines in French", async ({ page }) => {
  await editFile(PAGE, (json) => {
    (json.title as Record<string, string>).fr = "";
  });
  const answer = await page.goto("/en/shipping");
  await expect(page.locator('head link[hreflang="x-default"]')).toHaveAttribute("href", /\/en\/shipping$/);
  await expect(page.locator('head link[hreflang="fr"]')).toHaveCount(0);
  expect(answer!.headers().link ?? "").not.toContain("hreflang");
});

test("text written only in English is shown when French is the default, never a blank", async ({ page }) => {
  await editFile("site.json", (json) => (json.languages = { enabled: ["en", "fr"], default: "fr" }));
  await editFile(PAGE, (json) => (json.title = { en: "Shipping" }));
  await page.goto("/fr/shipping");
  await expect(page).toHaveTitle(/^Shipping/);
});

test("the editor's language menu sets the language the preview opens in", async ({ page }) => {
  await openEditor(page, "/editor?page=shipping");
  await page.getByRole("combobox", { name: "Language in the preview" }).selectOption("fr");
  await expect(page.getByRole("link", { name: "Full screen" })).toHaveAttribute("href", /lang=fr/);
});

test("a missing French text is listed, with a way to its page", async ({ page }) => {
  await editFile(PAGE, (json) => {
    (json.title as Record<string, string>).fr = "";
  });
  await openEditor(page);
  const dialog = await openLanguages(page);
  await expect(dialog.getByText("French: Shipping · Title")).toBeVisible();
  await dialog.getByRole("button", { name: "Open page" }).first().click();
  await expect(page.getByRole("combobox", { name: "Page" })).toHaveValue("shipping");
});

test("a missing French text shows the English text in its field, marked", async ({ page }) => {
  await editFile(PAGE, (json) => {
    const first = (json.modules as { props: { blocks: { props: { text: Record<string, string> } }[] } }[])[0]!;
    first.props.blocks[0]!.props.text.fr = "";
  });
  await openEditor(page, "/editor?page=shipping");
  await inPreview(page, "Heading-shipping").click();
  await expect(settings(page).getByText("Not translated yet", { exact: false })).toBeVisible();
  await expect(settings(page).getByText("Shoppers see this until it is: Shipping")).toBeVisible();
});

test("both languages are typed beside each other, and only the shown ones have a box", async ({ page }) => {
  await openEditor(page);
  await inPreview(page, "Heading-hero").click();
  const box = (name: string) => settings(page).getByRole("textbox", { name, exact: true });
  await box("Text (English)").fill("Warm cookies");
  await box("Text (French)").fill("Biscuits chauds");
  await expect(inPreview(page, "Heading-hero")).toHaveText("Warm cookies");
  // Formatted text: typing in one box right after the other keeps both.
  await inPreview(page, "Text-c1").click();
  for (const [name, text] of [["Text (English)", "Crisp"], ["Text (French)", "Croquant"]] as const) {
    await box(name).click();
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.type(text);
  }
  await expect(inPreview(page, "Text-c1")).toHaveText("Crisp");
  await saveNow(page);
  const [hero, columns] = (await saved("pages/home.json")).modules;
  expect(hero.props.blocks[0].props.text).toEqual({ en: "Warm cookies", fr: "Biscuits chauds" });
  expect(columns.props.column1.find((item: { type: string }) => item.type === "Text").props.text).toEqual({ en: "<p>Crisp</p>", fr: "<p>Croquant</p>" });

  const dialog = await openLanguages(page);
  await dialog.getByRole("checkbox", { name: "Show the store in French" }).uncheck();
  await dialog.getByRole("button", { name: "Close" }).click();
  await expect(box("Text")).toBeVisible();
  await expect(settings(page).getByText("French")).toHaveCount(0);
});

test("changing the default language keeps every address working", async ({ page }) => {
  await openEditor(page);
  const dialog = await openLanguages(page);
  await dialog.getByRole("combobox", { name: "Default language" }).selectOption("fr");
  await dialog.getByRole("button", { name: "Close" }).click();
  await saveNow(page);
  expect(((await saved("site.json")) as { languages: { default: string } }).languages.default).toBe("fr");
  await page.goto("/fr/shipping");
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await page.goto("/en/shipping");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test("with French off, a French address goes to the English one", async ({ page }) => {
  await openEditor(page);
  const dialog = await openLanguages(page);
  await dialog.getByRole("checkbox", { name: "Show the store in French" }).uncheck();
  // One language has nothing to choose between.
  await expect(page.getByLabel("Language in the preview")).toHaveCount(0);
  await dialog.getByRole("button", { name: "Close" }).click();
  await saveNow(page);
  expect(((await saved("site.json")) as { languages: { enabled: string[] } }).languages.enabled).toEqual(["en"]);
  await page.goto("/fr/shipping");
  await expect(page).toHaveURL(/\/en\/shipping$/);
});
