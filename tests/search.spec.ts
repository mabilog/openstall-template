import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import type { Item, Product } from "../builder/content/schemas";
import { button, inPreview, openEditor, resetStore, saveNow, settings, STORE, writeStore } from "./helpers/browser";
import { product, variant } from "./helpers/products";

test.beforeEach(resetStore);

async function edit<T>(file: string, change: (json: T) => void) {
  const json = JSON.parse(await readFile(`${STORE}/content/${file}`, "utf8")) as T;
  change(json);
  await writeStore(`${STORE}/content/${file}`, `${JSON.stringify(json, null, 2)}\n`);
}
const editProducts = (change: (products: Product[]) => void) => edit<{ products: Product[] }>("products.json", ({ products }) => change(products));
const opener = (page: Page) => page.locator('[data-item="Search-header"]').getByRole("link");
const box = (page: Page) => page.getByRole("combobox", { name: "Search the store" });
const options = (page: Page) => page.getByRole("dialog").getByRole("option");
const results = (page: Page) => page.locator('[data-module="search-results"]');
const cards = (page: Page) => results(page).locator('[data-part="card"] h2');
const axe = async (page: Page) => (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html.slice(0, 160))]);

test("nothing of the search loads before it is opened, and then it works by keyboard alone", async ({ page }) => {
  const asked: string[] = [];
  page.on("response", async (response) => {
    if (response.url().includes("search-index")) asked.push("index");
    else if (/\.js/.test(response.url()) && (await response.text().catch(() => "")).includes("class SearchableMap")) asked.push("library");
  });
  await page.goto("/en");
  await page.waitForLoadState("networkidle");
  expect(asked).toEqual([]);
  await opener(page).focus();
  await page.keyboard.press("Enter");
  await expect(box(page)).toBeFocused();
  await page.keyboard.type("choc");
  await expect(options(page).first()).toHaveText(/^Chocolate chip/);
  await expect(options(page).first().locator("mark")).toHaveText("Chocolate");
  await expect(options(page).first()).toHaveText(/From \$18\.00$/, { useInnerText: true });
  expect([...new Set(asked)].sort()).toEqual(["index", "library"]);
  await expect(page.getByRole("dialog").getByRole("status")).toHaveText(/^Results for “choc”: \d+$/);
  expect(await axe(page)).toEqual([]);
  // Escape closes and gives the focus back.
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(opener(page)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(box(page)).toHaveValue("");
  await page.keyboard.type("gingr snap");
  await expect(options(page).first()).toHaveText(/^Ginger snap/);
  await page.keyboard.press("ArrowUp");
  await expect(options(page).last()).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("ArrowDown");
  await expect(page.locator('[role="option"][aria-selected="true"]')).toHaveCount(0);
  await page.keyboard.press("ArrowDown");
  await expect(options(page).first()).toHaveAttribute("aria-selected", "true");
  await expect(box(page)).toHaveAttribute("aria-activedescendant", (await options(page).first().getAttribute("id"))!);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/en\/products\/ginger-snap$/);
});

test("Enter opens the results, which are in the language of the page", async ({ page }) => {
  await editProducts(([first]) => (first!.name = { en: "Maple", fr: "Biscuit à l’érable" }));
  await page.goto("/fr");
  await opener(page).click();
  await page.getByRole("dialog").getByRole("combobox").fill("erable");
  await expect(options(page).first()).toHaveText(/^Biscuit à l’érable/);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/fr\/search\?q=erable$/);
  await expect(cards(page)).toHaveText(["Biscuit à l’érable"]);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await page.getByRole("link", { name: "English" }).click();
  await expect(page).toHaveURL(/\/en\/search$/);
  await results(page).getByRole("textbox").fill("shipping");
  await button(page, "Search").click();
  await expect(page).toHaveURL(/\/en\/search\?q=shipping$/);
  await expect(results(page).getByRole("link", { name: "Shipping" })).toHaveAttribute("href", "/en/shipping");
  expect(await axe(page)).toEqual([]);
});

test("a draft is not in the file with the texts", async ({ page }) => {
  await editProducts((products) => products.push(product("secret", [variant("s", 100, 100)], { status: "draft", name: { en: "Hidden cookie" } })));
  const answer = await page.request.get("/en/search-index.json");
  expect(answer.status()).toBe(200);
  const text = await answer.text();
  expect(text).toContain("Ginger snap");
  expect(text).not.toMatch(/secret|Hidden cookie/);
  expect(text.length).toBeLessThan(50_000);
});

test("code that is typed shows as text and runs nothing", async ({ page }) => {
  const typed = "<img src=x onerror=alert(1)>";
  let ran = false;
  page.on("dialog", (dialog) => ((ran = true), void dialog.dismiss()));
  await page.goto(`/en/search?q=${encodeURIComponent(typed)}`);
  await expect(results(page).getByRole("status").first()).toContainText(typed);
  await expect(results(page).getByText(/^Try another word/)).toBeVisible();
  await opener(page).click();
  await box(page).fill(typed);
  await expect(page.getByRole("dialog").getByRole("status")).toContainText(typed);
  await expect(page.locator('img[src="x"]')).toHaveCount(0);
  expect(ran).toBe(false);
  // Longer than 100 letters is cut.
  await page.goto(`/en/search?q=${"a".repeat(300)}`);
  await expect(results(page).getByRole("textbox")).toHaveValue("a".repeat(100));
});

test("sorting by price follows the country, and Back from a product keeps results, order and page", async ({ page }) => {
  const many = Array.from({ length: 30 }, (_, index) => product(`p${index + 1}`, [variant(`v${index + 1}`, 1000 + index * 100, index === 29 ? null : 5000 - index * 100)], { name: { en: `Cookie ${index + 1}` } }));
  await edit<{ collections: { productIds: string[] }[] }>("collections.json", ({ collections }) => (collections[0]!.productIds = []));
  await editProducts((products) => products.splice(0, products.length, ...many));
  await page.goto("/en/search?q=cookie");
  await expect(cards(page)).toHaveCount(24);
  await page.getByRole("combobox", { name: "Sort by" }).selectOption("price-asc");
  await expect(cards(page).first()).toHaveText("Cookie 1");
  await page.getByRole("combobox", { name: "Country" }).selectOption("US");
  await expect(cards(page).first()).toHaveText("Cookie 29");
  await page.getByRole("link", { name: "Page 2", exact: true }).click();
  await expect(page).toHaveURL(/\/en\/search\?q=cookie&sort=price-asc&page=2$/);
  // Not sold in the USA, and still found.
  await expect(cards(page)).toHaveCount(6);
  await expect(results(page).locator('[data-part="card"]').last()).toHaveText(/^Cookie 30\s*Unavailable$/, { useInnerText: true });
  const names = await cards(page).allTextContents();
  await results(page).locator('[data-part="card"]').first().click();
  await expect(page).toHaveURL(/\/en\/products\//);
  await page.goBack();
  await expect(page).toHaveURL(/\?q=cookie&sort=price-asc&page=2$/);
  await expect(cards(page)).toHaveText(names);
  await expect(page.getByRole("combobox", { name: "Sort by" })).toHaveValue("price-asc");
});

test("a file that does not load says so, and can be tried again", async ({ page }) => {
  await page.route("**/search-index.json", (route) => route.abort());
  await page.goto("/en/search?q=ginger");
  await expect(results(page).getByRole("status").first()).toHaveText("Search did not load.");
  await page.unroute("**/search-index.json");
  await button(page, "Try again").click();
  await expect(cards(page)).toHaveText(["Ginger snap"]);
});

test("without JavaScript the button leads to a page that links to the collections", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  await page.goto("/en");
  await opener(page).click();
  await expect(page).toHaveURL(/\/en\/search$/);
  // By element, because text selectors skip this one.
  await expect(page.locator("noscript p")).toBeVisible();
  await expect(page.locator("noscript a")).toHaveAttribute("href", "/en/collections/cookies");
  await context.close();
});

test("on a phone the window fits the screen", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/fr");
  await opener(page).click();
  await page.getByRole("dialog").getByRole("combobox").fill("e");
  await expect(options(page).first()).toBeVisible();
  const frame = (await page.getByRole("dialog").boundingBox())!;
  expect([frame.x >= 0, frame.x + frame.width <= 320, frame.y + frame.height <= 640]).toEqual([true, true, true]);
  await page.goto("/fr/search?q=chocolat");
  await expect(cards(page).first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("in the editor a new product is found before Save, and the owner picks what shows when nothing is found", async ({ page }) => {
  await edit<{ modules: Item[] }>("templates/search.json", ({ modules }) => expect(modules).toHaveLength(1));
  await openEditor(page, "/editor?page=template:search");
  const found = inPreview(page, "SearchResults-start");
  await expect(found.locator('[data-part="card"] h2').first()).toHaveText("Chocolate chip");
  await page.getByLabel("Shown in the preview").selectOption({ label: "Without results" });
  await expect(found.getByText(/^Try another word/)).toBeVisible();
  await found.getByRole("heading", { level: 1 }).click();
  const group = settings(page).getByRole("group", { name: "Collection shown when nothing is found" });
  await group.getByRole("button", { name: "Choose", exact: false }).click();
  await expect(group.getByRole("listitem")).toHaveCount(1);
  await group.getByRole("listitem").getByRole("button").click();
  await expect(found.locator('[data-part="card"]')).toHaveCount(3);
  await saveNow(page);
  await page.goto("/en/search?q=zzzz");
  await expect(cards(page)).toHaveCount(3);

  await openEditor(page);
  await page.getByText("Shop", { exact: true }).click();
  await button(page, "Products").click();
  await button(page, "Duplicate Ginger snap").click();
  await page.getByRole("dialog").getByRole("textbox", { name: "Name (English)", exact: true }).fill("Zucchini bread");
  await page.getByText("In the store", { exact: true }).click();
  await page.waitForTimeout(800); // the draft is written a moment after typing
  await page.goto("/editor/preview?page=home");
  await opener(page).click();
  await box(page).fill("zucchini");
  await expect(options(page).first()).toHaveText(/^Zucchini bread/);
});
