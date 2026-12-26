import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import type { Product } from "../builder/content/schemas";
import { button, inPreview, openEditor, resetStore, saved, saveNow, settings, STORE, writeStore } from "./helpers/browser";
import { product, variant } from "./helpers/products";

test.beforeEach(resetStore);

type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- tests reach into files freely
async function editFile(file: string, change: (json: Json) => void) {
  const path = `${STORE}/content/${file}`;
  const json = JSON.parse(await readFile(path, "utf8")) as Json;
  change(json);
  await writeStore(path, `${JSON.stringify(json, null, 2)}\n`);
}

const visibility = { desktop: true, tablet: true, mobile: true };
const item = (type: string, id: string, props: Json = {}): Json => ({ type, props: { id, visibility, ...props } });
const both = (text: string) => ({ en: text, fr: text });
const photo = (name: string) => ({ src: `/images/${name}.svg`, alt: {}, decorative: true, width: 800, height: 600 });
const put = (...modules: Json[]) => editFile("pages/terms.json", (page) => (page.modules = modules));
const featured = (products: Json, props: Json = {}) => item("FeaturedProducts", "featured", { products, most: 12, ...props });
const ofCookies = { from: "collection", collectionId: "cookies" };
const names = (page: Page) => page.locator('[data-item="featured"] [data-part="card"] :is(h2, h3)');
const axe = async (page: Page) => (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html.slice(0, 160))]);

test("Featured products fits every width with 1, 2, 5 and 12 products, in both languages and all schemes", async ({ page }) => {
  test.setTimeout(120_000);
  const many = Array.from({ length: 12 }, (_, index) =>
    product(`p${index}`, [variant(`v${index}`, 123456, 99)], {
      name: both(index % 3 ? "Oat" : "Biscuit au beurre noisette et aux pépites de chocolat noir"),
      summary: both("A short summary."),
      badge: index % 2 ? null : both("Nouveau"),
      photos: index === 4 ? [] : [photo("cookies"), photo("ginger-snap")],
    } as Partial<Product>),
  );
  await editFile("products.json", (json) => json.products.push(...many));
  await editFile("theme.json", (theme) => (theme.cards = { stars: true, summary: true, secondPhoto: true, shape: "portrait" }));
  for (const [count, scheme] of [[1, "plain"], [2, "tint"], [5, "dark"], [12, "plain"]] as const) {
    const list = { from: "chosen", productIds: many.slice(0, count).map(({ id }) => id) };
    await put(featured(list, { columns: 5, style: { scheme } }), { ...featured(list, { swipe: "yes", style: { scheme } }), props: { ...featured(list, { swipe: "yes", style: { scheme } }).props, id: "swiped" } });
    for (const width of [360, 768, 1280]) {
      const where = `${count} ${width}`;
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${count % 2 ? "fr" : "en"}/terms`);
      await expect(names(page), where).toHaveCount(count);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), where).toBe(width);
      if (width !== 768) expect(await axe(page), where).toEqual([]);
      if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/featured-${count}-${width}.png`, fullPage: true });
    }
  }
  // On a phone the row scrolls by itself, and the page does not.
  await page.setViewportSize({ width: 360, height: 900 });
  expect(await page.locator('[data-item="swiped"] ul').evaluate((list) => list.scrollWidth > list.clientWidth * 3)).toBe(true);
});

test("cards follow the catalogue: names, prices, the collection's order and the visitor's country", async ({ page }) => {
  await put(featured(ofCookies));
  await page.goto("/en/terms");
  await expect(names(page)).toHaveText(["Chocolate chip", "Oat and raisin", "Ginger snap"]);
  await editFile("products.json", ({ products }) => {
    products[0].name.en = "Double chocolate";
    for (const entry of products[0].variants) entry.price = { CAD: 4321, USD: 1234 };
  });
  await editFile("collections.json", ({ collections }) => collections[0].productIds.reverse());
  for (const address of ["/en/terms", "/en/collections/cookies"]) {
    await page.goto(address);
    const card = page.locator('[data-part="card"]').filter({ hasText: "Double chocolate" });
    await expect(card, address).toHaveCount(1);
    await expect(card.getByText("$43.21"), address).toBeVisible();
  }
  await page.goto("/en/terms");
  await expect(names(page)).toHaveText(["Ginger snap", "Oat and raisin", "Double chocolate"]);
  await page.getByRole("combobox", { name: "Country" }).selectOption("US");
  await expect(page.locator('[data-item="featured"] [data-currency="CAD"]:visible')).toHaveCount(0);
  await expect(page.locator('[data-item="featured"] [data-part="price"] > [data-currency="USD"]:visible')).toHaveCount(3);
  await expect(page.locator('[data-item="featured"]').getByText("$12.34")).toBeVisible();
  // Each card is one link, once.
  await expect(page.locator('[data-item="featured"] li a')).toHaveCount(3);
  await page.locator('[data-item="featured"] li a').first().click();
  await expect(page).toHaveURL(/\/en\/products\/ginger-snap$/);
});

test("what is deleted or a draft is left out, and a module with nothing left is hidden", async ({ page }) => {
  await editFile("products.json", ({ products }) => (products[2].status = "draft"));
  await put(featured({ from: "chosen", productIds: ["ginger-snap", "gone", "oat-and-raisin"] }), item("CollectionList", "list", { cards: [item("CollectionCard", "none", { collection: null }), item("CollectionCard", "gone", { collection: { kind: "collection", collectionId: "gone" } })] }));
  await page.goto("/en/terms");
  await expect(names(page)).toHaveText(["Oat and raisin"]);
  await expect(page.locator('[data-item="list"]')).toBeHidden();
  await put(featured({ from: "chosen", productIds: ["ginger-snap", "gone"] }));
  await page.reload();
  await expect(page.locator("main")).toBeAttached();
  await expect(page.locator('[data-item="featured"]')).toHaveCount(0);
});

test("the theme decides what every card shows", async ({ page }) => {
  await editFile("products.json", ({ products }) => Object.assign(products[0], { summary: both("Crisp outside."), photos: [photo("cookies"), photo("ginger-snap")] }));
  await put(featured(ofCookies));
  const card = page.locator('[data-item="featured"] [data-part="card"]').first();
  await page.goto("/en/terms");
  await expect(card.getByText("Favourite")).toBeVisible();
  await expect(card.getByText("Crisp outside.")).toHaveCount(0);
  await expect(card.locator("img")).toHaveCount(1);

  await openEditor(page);
  await button(page, "Theme").click();
  await page.getByLabel("Show the badge").uncheck();
  await page.getByLabel("Show the summary").check();
  await page.getByLabel(/^Show the second photo/).check();
  await page.getByRole("region", { name: "Product cards" }).getByLabel("Shape of the photo").selectOption({ label: "Wide" });
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await saveNow(page);
  expect((await saved("theme.json")).cards).toEqual({ stars: false, badge: false, summary: true, secondPhoto: true, shape: "landscape" });
  await page.goto("/en/terms");
  await expect(card.getByText("Favourite")).toHaveCount(0);
  await expect(card.getByText("Crisp outside.")).toBeVisible();
  const box = (await card.locator("[data-shape]").boundingBox())!;
  expect(box.width / box.height).toBeCloseTo(1.5, 1);
  const second = card.locator("img").nth(1);
  await expect(second).toHaveCSS("opacity", "0");
  await card.hover();
  await expect(second).toHaveCSS("opacity", "1");
});

test("a collection list shows photos and names, and each card is one link", async ({ page }) => {
  const card = (id: string, props: Json = {}) => item("CollectionCard", id, { collection: { kind: "collection", collectionId: "cookies" }, ...props });
  await put(item("CollectionList", "list", { shape: "circle", cards: [card("one"), card("two", { image: photo("cookies") })] }));
  for (const width of [360, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/fr/terms");
    const links = page.locator('[data-item="list"]').getByRole("link", { name: "Tous les biscuits", exact: true });
    await expect(links).toHaveCount(2);
    await expect(links.first().locator("img")).toHaveAttribute("src", /chocolate-chip/);
    await expect(links.nth(1).locator("img")).toHaveAttribute("src", /cookies/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    expect(await axe(page)).toEqual([]);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/collections-${width}.png`, fullPage: true });
  }
  await page.locator('[data-item="one"]').click();
  await expect(page).toHaveURL(/\/fr\/collections\/cookies$/);
});

test("products are picked by photo and name, put in order, and only their IDs are saved", async ({ page }) => {
  await openEditor(page);
  await button(page, "Add").first().click();
  await button(page, "Add Featured products").click();
  const drawn = page.frameLocator("#preview-frame").locator('[data-module="featured-products"] [data-part="card"] h3');
  await expect(drawn).toHaveText(["Chocolate chip", "Oat and raisin", "Ginger snap"]);
  const panel = settings(page);
  await panel.getByRole("radio", { name: "A collection" }).check();
  await expect(panel.getByRole("button", { name: "All cookies" })).toHaveAttribute("aria-current", "true");
  await panel.getByRole("radio", { name: "Chosen products" }).check();
  await panel.getByRole("button", { name: "Remove Chocolate chip" }).click();
  await panel.getByRole("button", { name: "Move Ginger snap up" }).click();
  await expect(drawn).toHaveText(["Ginger snap", "Oat and raisin"]);
  await panel.getByRole("searchbox", { name: /^Add a product/ }).fill("CHOC");
  const found = panel.getByRole("group", { name: "Add a product" }).getByRole("listitem");
  await expect(found).toHaveCount(1);
  await expect(found.locator("img")).toHaveAttribute("src", /chocolate-chip/);
  await found.getByRole("button").click();
  await expect(drawn).toHaveText(["Ginger snap", "Oat and raisin", "Chocolate chip"]);
  await saveNow(page);
  expect((await saved("pages/home.json")).modules.at(-1).props.products).toEqual({ from: "chosen", productIds: ["ginger-snap", "oat-and-raisin", "chocolate-chip"] });
});

test("the editor shows what is missing, and why a module is hidden", async ({ page }) => {
  await editFile("products.json", ({ products }) => (products[2].status = "draft"));
  await editFile("pages/home.json", ({ modules }) => modules.unshift(featured({ from: "chosen", productIds: ["ginger-snap", "gone"] })));
  await openEditor(page);
  await expect(inPreview(page, "featured").locator('[data-part="placeholder"]')).toHaveCount(4);
  await inPreview(page, "featured").click({ position: { x: 3, y: 3 } });
  const panel = settings(page);
  await expect(panel.getByText("A product that no longer exists")).toBeVisible();
  await expect(panel.getByText("Ginger snap (Draft)").first()).toBeVisible();
  await expect(panel.getByText("There is nothing to show here now")).toBeVisible();
  await panel.getByRole("group", { name: "Add a product" }).getByRole("button", { name: "Oat and raisin" }).click();
  await expect(panel.getByText("There is nothing to show here now")).toHaveCount(0);
  await expect(inPreview(page, "featured").locator('[data-part="card"]')).toHaveCount(1);
});
