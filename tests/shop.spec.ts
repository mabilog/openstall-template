import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import type { Product } from "../builder/content/schemas";
import { button, draftOf, inPreview, openEditor, resetStore, saved, saveNow, settings, STORE, writeStore } from "./helpers/browser";
import { product, variant } from "./helpers/products";

test.beforeEach(resetStore);

type File = { products: Product[]; collections: { productIds: string[] }[] };
async function editFile(file: string, change: (json: File) => void) {
  const path = `${STORE}/content/${file}`;
  const json = JSON.parse(await readFile(path, "utf8")) as File;
  change(json);
  await writeStore(path, `${JSON.stringify(json, null, 2)}\n`);
}
/** The development server takes a moment to know an address that is new. */
async function visit(page: Page, address: string) {
  await expect.poll(async () => (await page.request.get(address)).status(), { timeout: 15_000 }).toBe(200);
  await page.goto(address);
}
const item = (page: Page, id: string) => page.locator(`[data-item="${id}-start"]`);
const seen = { useInnerText: true };
const country = (page: Page) => page.getByRole("combobox", { name: "Country" });
const cards = (page: Page) => page.locator('[data-module="collection-grid"] h2');
const axe = async (page: Page) => (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html.slice(0, 160))]);

/** 30 products. The cheapest are at the end of the owner's order. In US dollars the order is the other way round. */
async function manyProducts() {
  const many = Array.from({ length: 30 }, (_, index) => product(`p${index + 1}`, [variant(`v${index + 1}`, 3000 - index * 100, 1000 + index * 100)], { publishedAt: `2026-11-${String((index % 28) + 1).padStart(2, "0")}` }));
  await editFile("products.json", (json) => (json.products = many));
  await editFile("collections.json", (json) => (json.collections[0]!.productIds = many.map(({ id }) => id)));
}

test("the page has name, price and description before any script, and tells search engines about itself", async ({ page, request }) => {
  const html = await (await request.get("/en/products/chocolate-chip")).text();
  const body = html.slice(html.indexOf("<body"), html.indexOf("<script", html.indexOf("<main")));
  for (const text of ["Chocolate chip</h1>", "$18.00", "$14.00", "pinch of sea salt", "Add to cart"]) expect(body).toContain(text);
  await page.goto("/fr/products/chocolate-chip?variant=chocolate-chip-twelve");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/fr\/products\/chocolate-chip$/);
  await expect(page.locator('link[hreflang="en"]')).toHaveAttribute("href", /\/en\/products\/chocolate-chip$/);
  const data = JSON.parse((await page.locator('script[type="application/ld+json"]').first().textContent())!);
  expect(data).toMatchObject({ "@type": "Product", name: "Pépites de chocolat", offers: [{ price: "18.00", priceCurrency: "CAD" }, { price: "32.00" }] });
  expect(await axe(page)).toEqual([]);
});

test("a choice changes price, SKU, photo, button and address, and is there after a reload", async ({ page }) => {
  await editFile("products.json", ({ products }) => {
    const [first, second] = products as [Product, Product];
    first.photos.push(...second.photos);
    first.variants[1] = { ...first.variants[1]!, available: false, photo: second.photos[0]!.src, compareAt: { CAD: 3600, USD: null } };
  });
  const errors: string[] = [];
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  await page.goto("/en/products/chocolate-chip");
  await expect(item(page, "ProductPrice")).toHaveText("$18.00", seen);
  await expect(item(page, "ProductSku")).toHaveText("SKU: CHOC-06");
  await page.getByRole("radio", { name: "Box of 12 (Unavailable)" }).check();
  // The price before has words for people who cannot see the line through it.
  await expect(item(page, "ProductPrice").locator('[data-currency="CAD"]')).toHaveText("Was $36.00 Now $32.00");
  await expect(item(page, "ProductPrice").locator("p")).toHaveAttribute("aria-live", "polite");
  await expect(item(page, "ProductSku")).toHaveText("SKU: CHOC-12");
  await expect(item(page, "AddToCart").getByRole("button")).toBeDisabled();
  await expect(item(page, "AddToCart")).toHaveText("Unavailable", seen);
  await expect(button(page, "Photo 2")).toHaveAttribute("aria-current", "true");
  await expect(page).toHaveURL(/\?variant=chocolate-chip-twelve$/);
  await page.reload();
  await expect(page.getByRole("radio", { name: "Box of 12" })).toBeChecked();
  await expect(item(page, "ProductSku")).toHaveText("SKU: CHOC-12");
  // By keyboard: the options, and the photos.
  await page.getByRole("radio", { name: "Box of 12" }).focus();
  await page.keyboard.press("ArrowLeft");
  await expect(item(page, "ProductSku")).toHaveText("SKU: CHOC-06");
  await page.locator('[data-part="photo"]').focus();
  await page.keyboard.press("ArrowLeft");
  await expect(button(page, "Photo 1")).toHaveAttribute("aria-current", "true");
  await button(page, "Next photo").click();
  await expect(button(page, "Photo 2")).toHaveAttribute("aria-current", "true");
  await expect.poll(() => page.locator('[data-part="photo"]').evaluate((row) => Math.round(row.scrollLeft / row.clientWidth))).toBe(1);
  expect(errors).toEqual([]);
  expect(await axe(page)).toEqual([]);
});

test("the owner's words for Add to cart show in their own language only", async ({ page }) => {
  await openEditor(page);
  await button(page, "Store text").click();
  await page.getByRole("textbox", { name: "Ajouter au panier (French)" }).fill("Dans mon panier");
  await button(page, "Close").click();
  await saveNow(page);
  await page.goto("/fr/products/ginger-snap");
  await expect(item(page, "AddToCart")).toHaveText("Dans mon panier", seen);
  await page.goto("/en/products/ginger-snap");
  await expect(item(page, "AddToCart")).toHaveText("Add to cart", seen);
});

test("the quantity stays from 1 to 99, and an emptied box keeps the last number", async ({ page }) => {
  await page.goto("/en/products/ginger-snap");
  const quantity = page.getByRole("spinbutton", { name: "Quantity" });
  await expect(page.getByRole("button", { name: "Photo 1" })).toHaveCount(0);
  await button(page, "One more").click();
  await expect(quantity).toHaveValue("2");
  await quantity.fill("");
  await expect(quantity).toHaveValue("");
  await quantity.blur();
  await expect(quantity).toHaveValue("2");
  for (const [typed, kept] of [["500", "99"], ["0", "99"], ["7", "7"]] as const) {
    await quantity.fill(typed);
    await quantity.blur();
    await expect(quantity).toHaveValue(kept);
  }
});

test("without a price in US dollars it is unavailable in the USA, and sold in Canada", async ({ page }) => {
  await editFile("products.json", ({ products }) => products[0]!.variants.forEach((entry) => (entry.price.USD = null)));
  await page.goto("/en/products/chocolate-chip");
  await expect(item(page, "AddToCart").getByRole("button", { name: "Add to cart" })).toBeEnabled();
  await country(page).selectOption("US");
  await expect(item(page, "AddToCart").getByRole("button", { name: "Unavailable" })).toBeDisabled();
  await expect(item(page, "ProductPrice")).toHaveText("Unavailable", seen);
  await page.goto("/en/collections/cookies");
  await expect(page.getByRole("link", { name: /Chocolate chip/ })).toHaveText(/Unavailable$/, seen);
  await country(page).selectOption("CA");
  await expect(page.getByRole("link", { name: /Chocolate chip/ })).toHaveText(/From \$18\.00$/, seen);
});

test("the country and the language keep the shopper on the same product, and no wrong price shows first", async ({ page }) => {
  await page.goto("/en/products/chocolate-chip");
  await country(page).selectOption("US");
  const prices = page.locator("[data-currency]");
  const visible = () => prices.evaluateAll((all) => [...new Set(all.filter((element) => element.checkVisibility()).map((element) => element.getAttribute("data-currency")))]);
  expect(await visible()).toEqual(["USD"]);
  await expect(item(page, "ProductPrice")).toMatchAriaSnapshot("- paragraph: $14.00");
  await page.getByRole("link", { name: "Français" }).click();
  await expect(page).toHaveURL(/\/fr\/products\/chocolate-chip$/);
  await expect(page.getByRole("combobox", { name: "Pays" })).toHaveValue("US");
  // The page as it is before any of its scripts ran.
  await page.route("**/_next/static/**/*.js*", (route) => route.abort());
  await page.goto("/en/products/chocolate-chip", { waitUntil: "domcontentloaded" });
  expect(await visible()).toEqual(["USD"]);
  await expect(item(page, "ProductPrice")).toHaveText("$14.00", seen);
});

test("low to high shows the cheapest of all 30 first, follows the country, and Back keeps the place", async ({ page }) => {
  await manyProducts();
  await visit(page, "/en/collections/cookies");
  await expect(cards(page)).toHaveCount(12);
  await expect(cards(page).first()).toHaveText("p1");
  const sort = page.getByRole("combobox", { name: "Sort by" });
  await sort.focus();
  await sort.selectOption({ label: "Price, low to high" });
  await expect(cards(page).first()).toHaveText("p30");
  await expect(sort).toBeFocused();
  await expect(page.locator('[data-module="collection-grid"]').getByRole("status")).toHaveText("Sorted by: Price, low to high");
  await expect(page).toHaveURL(/\/collections\/cookies\?sort=price-asc$/);
  await country(page).selectOption("US");
  await expect(cards(page).first()).toHaveText("p1");
  await country(page).selectOption("CA");
  await page.getByRole("link", { name: "Page 2", exact: true }).click();
  await expect(cards(page).first()).toHaveText("p18");
  await expect(page).toHaveURL(/\?sort=price-asc&page=2$/);

  await visit(page, "/en/products/p18");
  await page.goBack();
  await expect(cards(page).first()).toHaveText("p18");
  await expect(sort).toHaveValue("price-asc");
  await page.goBack();
  await expect(cards(page).first()).toHaveText("p30");
  await sort.selectOption({ label: "Relevant" });
  await expect(page).toHaveURL(/\/collections\/cookies$/);
  await expect(cards(page).first()).toHaveText("p1");
  // Newest first; equal days keep the owner's order.
  await page.goto("/en/collections/cookies?sort=newest");
  await expect(cards(page).first()).toHaveText("p28");
  for (const strange of ["?sort=cheapest", "?sort=&page=x"]) {
    await page.goto(`/en/collections/cookies${strange}`);
    await expect(sort).toBeVisible();
    await expect(cards(page).first()).toHaveText("p1");
  }
  await page.goto("/en/collections/cookies?sort=price-asc&page=99");
  await expect(cards(page)).toHaveCount(6);
});

test("page 2 has an address of its own and needs no script", async ({ page, browser }) => {
  await manyProducts();
  await visit(page, "/en/collections/cookies/page/2");
  await expect(page).toHaveTitle("All cookies, Page 2 | Cookie Shop");
  await page.getByRole("combobox", { name: "Sort by" }).selectOption("price-desc");
  await expect(page).toHaveURL(/\/collections\/cookies\?sort=price-desc$/);
  await page.goBack();
  await expect(cards(page).first()).toHaveText("p13");
  await page.getByRole("link", { name: "Français" }).click();
  await expect(page).toHaveURL(/\/fr\/collections\/cookies\/page\/2$/);

  const plain = await (await browser.newContext({ javaScriptEnabled: false, baseURL: new URL(page.url()).origin })).newPage();
  await plain.goto("/en/collections/cookies");
  await plain.getByRole("link", { name: "Page 2", exact: true }).click();
  await expect(plain).toHaveURL(/\/en\/collections\/cookies\/page\/2$/);
  await expect(cards(plain).first()).toHaveText("p13");
  await expect(plain.getByRole("combobox", { name: "Sort by" })).toBeHidden();
  await expect(plain.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/en\/collections\/cookies\/page\/2$/);
  await plain.context().close();
  expect((await page.request.get("/en/collections/cookies/page/4")).status()).toBe(404);
  expect((await page.request.get("/en/collections/cookies/page/1")).status()).toBe(404);
});

test("related products leave out the current one, and go away when there are none", async ({ page }) => {
  await page.goto("/en/products/chocolate-chip");
  await expect(item(page, "RelatedProducts").getByRole("heading", { level: 3 })).toHaveText(["Oat and raisin", "Ginger snap"]);
  await editFile("collections.json", (json) => (json.collections[0]!.productIds = ["chocolate-chip"]));
  await page.goto("/en/products/chocolate-chip");
  await expect(item(page, "ProductTitle")).toBeVisible();
  await expect(item(page, "RelatedProducts")).toBeHidden();
});

test("nothing runs off a phone's screen, and the collection passes the accessibility rules", async ({ page }) => {
  await editFile("products.json", ({ products }) => {
    products[0]!.name.fr = "Pépites de chocolat noir extraordinairement croustillantes ".repeat(3);
    products[1]!.photos = [];
  });
  await page.setViewportSize({ width: 360, height: 740 });
  for (const address of ["/fr/products/chocolate-chip", "/en/products/oat-and-raisin", "/fr/collections/cookies"]) {
    await page.goto(address);
    // It waits in the phone's menu, ready once the page works.
    await expect(page.locator("header select[data-ready]")).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), address).toBe(360);
  }
  expect(await axe(page)).toEqual([]);
});

test("moving a block in the template changes every product page, and the module itself stays", async ({ page }) => {
  await openEditor(page);
  await page.getByLabel("Page", { exact: true }).selectOption({ label: "Product page" });
  await expect(inPreview(page, "ProductTitle-start")).toHaveText("Chocolate chip");
  await page.getByLabel("Shown in the preview").selectOption({ label: "Ginger snap" });
  await expect(inPreview(page, "ProductTitle-start")).toHaveText("Ginger snap");
  await expect(settings(page).getByText("This is the layout of every product page.")).toBeVisible();
  await inPreview(page, "ProductPrice-start").click();
  // Past the stars, then past the title.
  await button(page, "Move up").click();
  await button(page, "Move up").click();
  // Puck selects what it moved once it has drawn it, which would undo a click made before that.
  await expect.poll(async () => (await draftOf(page, "content/templates/product.json")).modules[0].props.details[0].type).toBe("ProductPrice");
  await inPreview(page, "ProductDetails-start").click({ position: { x: 3, y: 3 } });
  await expect(settings(page).getByRole("button", { name: "Delete", exact: true })).toBeDisabled();
  await page.getByRole("tab", { name: "Style" }).click();
  await settings(page).getByRole("group", { name: "Images" }).getByRole("radio", { name: "Right" }).check();
  // The preview draws the header in one row, as the store does, and Save stays on a small laptop's screen.
  const [name, switcher] = await Promise.all(["Header-store", "CountrySwitcher-header"].map((id) => inPreview(page, id).boundingBox()));
  expect(switcher!.y - name!.y).toBeLessThan(40);
  await page.setViewportSize({ width: 1280, height: 900 });
  await expect(button(page, "Save")).toBeInViewport({ ratio: 1 });
  await saveNow(page);
  expect((await saved("templates/product.json")).modules[0].props.details[0].type).toBe("ProductPrice");
  for (const slug of ["chocolate-chip", "ginger-snap"]) {
    await page.goto(`/en/products/${slug}`);
    await expect(page.locator('[data-module="product-details"]')).toHaveAttribute("data-side", "right");
    expect(await item(page, "ProductPrice").evaluate((price) => price.compareDocumentPosition(document.querySelector("h1")!) & Node.DOCUMENT_POSITION_FOLLOWING)).toBeTruthy();
  }
});

test("a new product shows beside its form before Save, and in the store after", async ({ page }) => {
  await openEditor(page);
  const dialog = page.getByRole("dialog");
  await page.getByText("Shop", { exact: true }).click();
  await button(page, "Products").click();
  await dialog.getByRole("textbox", { name: "Name of a new product" }).fill("Maple");
  await dialog.getByRole("button", { name: "Add", exact: true }).click();
  const beside = dialog.frameLocator('iframe[title="Preview of the product page"]');
  await expect(beside.locator("h1")).toHaveText("Maple", { timeout: 20_000 });
  const asked: string[] = [];
  page.on("request", (request) => request.url().includes("/api/editor/content") && asked.push(request.url()));
  await dialog.getByRole("textbox", { name: "Name (English)", exact: true }).fill("Maple and pecan");
  await dialog.getByRole("textbox", { name: "One price: Price in CAD" }).fill("21.50");
  await expect(beside.locator("h1")).toHaveText("Maple and pecan");
  await expect(beside.locator('[data-block="product-price"]')).toHaveText("$21.50", seen);
  // Typing must not read all content from the server again, which on the live site means from GitHub.
  expect(asked).toEqual([]);
  await dialog.getByRole("radio", { name: "In the store" }).check();
  await button(page, "Close").click();
  await saveNow(page);
  await visit(page, "/en/products/maple");
  await expect(page.locator("h1")).toHaveText("Maple and pecan");
});
