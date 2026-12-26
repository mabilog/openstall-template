import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import type { Product, SiteFile } from "../builder/content/schemas";
import { button, inPreview, openEditor, resetStore, saved, saveNow, settings, STORE, writeStore } from "./helpers/browser";
import { product, variant } from "./helpers/products";

const EMAIL = "orders@example.com";
const KEY = "openstall:cart";

async function edit<T>(file: string, change: (json: T) => void) {
  const json = JSON.parse(await readFile(`${STORE}/content/${file}`, "utf8")) as T;
  change(json);
  await writeStore(`${STORE}/content/${file}`, `${JSON.stringify(json, null, 2)}\n`);
}
const editProducts = (change: (products: Product[]) => void) => edit<{ products: Product[] }>("products.json", ({ products }) => change(products));

test.beforeEach(async () => {
  await resetStore();
  await edit<SiteFile>("site.json", (site) => {
    site.email = EMAIL;
    site.shipping = { CAD: { flat: 1000, freeFrom: 10000 }, USD: { flat: 1000, freeFrom: 10000 } };
  });
});

type Line = { productId: string; variantId: string; quantity: unknown };
const line = (productId: string, quantity: unknown = 1, size = "six"): Line => ({ productId, variantId: `${productId}-${size}`, quantity });
/** Opens the cart as a shopper who has these in it. */
async function openCart(page: Page, lines: unknown[], address = "/en/cart") {
  await page.goto(address);
  await page.evaluate(([key, value]) => localStorage.setItem(key!, value!), [KEY, JSON.stringify({ version: 1, lines })]);
  await page.reload();
  await expect(page.locator('[data-module="cart"]')).not.toContainText(/Loading|Chargement/);
}
const stored = (page: Page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)!) as { lines: Line[] }, KEY);
const lines = (page: Page) => page.locator('[data-part="line"]');
const totals = (page: Page) => page.locator('[data-part="totals"]');
const emailOf = async (page: Page, name: string) => {
  const href = (await page.getByRole("link", { name, exact: true }).getAttribute("href"))!;
  return { href, ...(Object.fromEntries(new URLSearchParams(href.slice(href.indexOf("?") + 1))) as { subject: string; body: string }) };
};
const axe = async (page: Page) => (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html.slice(0, 160))]);

test("adding twice raises the quantity, says so with a link, and stores no name and no price", async ({ page }) => {
  await page.goto("/en/products/chocolate-chip");
  const add = page.locator('[data-item="AddToCart-start"]');
  await button(page, "Add to cart").click();
  await expect(add.getByRole("status")).toHaveText("Added. In your cart: 1");
  await page.getByRole("spinbutton", { name: "Quantity" }).fill("99");
  await button(page, "Add to cart").click();
  await expect(add.getByRole("status")).toHaveText("In your cart: 99. That is the most you can order.");
  await expect(page).toHaveURL(/\/en\/products\/chocolate-chip$/);
  // The message is about the choice that was added.
  await page.getByRole("radio", { name: "Box of 12" }).check();
  await expect(add.getByRole("status")).toHaveText("");
  await button(page, "Add to cart").click();
  expect(await stored(page)).toEqual({ version: 1, lines: [line("chocolate-chip", 99), line("chocolate-chip", 99, "twelve")] });
  expect(await axe(page)).toEqual([]);
  await add.getByRole("link", { name: "View cart" }).click();
  await expect(page).toHaveURL(/\/en\/cart$/);
  await expect(lines(page)).toHaveCount(2);
});

test("the totals follow the quantity and the country, and the language keeps the cart", async ({ page }) => {
  await openCart(page, [line("chocolate-chip"), line("ginger-snap", 1, "twelve")]);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Your cart");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await expect(totals(page)).toHaveText("Subtotal$50.00Shipping$10.00Total (CAD)$60.00");
  await expect(page.getByText("$50.00 more for free shipping")).toBeVisible();
  await expect(page.getByText("Taxes are not included.")).toBeVisible();
  const quantity = page.getByRole("spinbutton", { name: "Quantity of Chocolate chip, Box of 6" });
  await quantity.fill("4");
  await expect(totals(page)).toHaveText("Subtotal$104.00ShippingFreeTotal (CAD)$104.00");
  // An emptied box is not a removed line.
  await quantity.fill("");
  await expect(lines(page)).toHaveCount(2);
  await quantity.blur();
  await expect(quantity).toHaveValue("4");
  await page.getByRole("combobox", { name: "Country" }).selectOption("US");
  await expect(totals(page)).toHaveText(/Total \(USD\)/);
  const before = await stored(page);
  await page.getByRole("link", { name: "Français" }).click();
  await expect(page).toHaveURL(/\/fr\/cart$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Votre panier");
  await expect(lines(page).first()).toContainText("Pépites de chocolat");
  expect(await stored(page)).toEqual(before);
  // On a product too: the same product, and the cart as it was.
  await page.goto("/fr/products/ginger-snap");
  await page.getByRole("link", { name: "English" }).click();
  await expect(page).toHaveURL(/\/en\/products\/ginger-snap$/);
  expect(await stored(page)).toEqual(before);
});

test("nonsense in storage never changes a price and never crashes", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await openCart(page, [{ ...line("chocolate-chip", 2), price: 1, unit: 1, name: "Free" }, line("ginger-snap", -5), line("ginger-snap", "9"), line("ginger-snap", 1e9), null, "x"]);
  await expect(lines(page)).toHaveCount(1);
  await expect(totals(page)).toHaveText(/^Subtotal\$36\.00/);
  for (const text of ["{", "null", '{"version":9}', '{"version":1,"lines":7}']) {
    await page.evaluate(([key, value]) => localStorage.setItem(key!, value!), [KEY, text]);
    await page.reload();
    await expect(page.getByText("Your cart is empty.")).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test("what is gone, not available or not sold here says so, and is left out of the total and the email", async ({ page }) => {
  await editProducts((products) => {
    products.find(({ id }) => id === "oat-and-raisin")!.variants[0]!.available = false;
    products.find(({ id }) => id === "ginger-snap")!.variants[0]!.price.USD = null;
  });
  await openCart(page, [line("deleted"), line("oat-and-raisin"), line("ginger-snap"), line("chocolate-chip")]);
  await expect(lines(page).nth(0)).toContainText("An item that is no longer sold");
  await expect(lines(page).nth(1)).toContainText("Not available right now");
  await expect(totals(page)).toHaveText(/^Subtotal\$36\.00/);
  await page.getByRole("combobox", { name: "Country" }).selectOption("US");
  await expect(lines(page).nth(2)).toContainText("Not sold in your country");
  await expect(totals(page)).toHaveText(/^Subtotal\$14\.00/);
  expect((await emailOf(page, "Order by email")).body).not.toMatch(/Oat|Ginger|no longer/);
  expect(await axe(page)).toEqual([]);
  // With nothing left to order there is no button.
  await button(page, "Remove Chocolate chip, Box of 6").click();
  await expect(page.getByRole("link", { name: "Order by email" })).toHaveCount(0);
});

test("a removed line can be taken back, and removing the last one gives the empty cart", async ({ page }) => {
  await openCart(page, [line("chocolate-chip", 3), line("ginger-snap")]);
  const status = page.locator('[data-module="cart"]').getByRole("status").first();
  await button(page, "Remove Chocolate chip, Box of 6").focus();
  await page.keyboard.press("Enter");
  await expect(status).toHaveText("Removed: Chocolate chip, Box of 6");
  await expect(button(page, "Undo")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(button(page, "Remove Chocolate chip, Box of 6")).toBeFocused();
  expect((await stored(page)).lines).toEqual([line("chocolate-chip", 3), line("ginger-snap")]);
  await button(page, "Remove Chocolate chip, Box of 6").click();
  await button(page, "Remove Ginger snap, Box of 6").click();
  await expect(page.getByText("Your cart is empty.")).toBeVisible();
  await expect(button(page, "Undo")).toBeFocused();
  await expect(page.getByRole("link", { name: "Continue shopping" })).toHaveAttribute("href", "/en");
  expect(await axe(page)).toEqual([]);
});

test("two tabs show the same cart", async ({ page, context }) => {
  await openCart(page, [line("chocolate-chip")]);
  const other = await context.newPage();
  await other.goto("/en/products/ginger-snap");
  await button(other, "Add to cart").click();
  await expect(lines(page)).toHaveCount(2);
  await button(page, "Remove Chocolate chip, Box of 6").click();
  await other.goto("/en/cart");
  await expect(lines(other)).toHaveCount(1);
  await other.getByRole("spinbutton").fill("5");
  await expect(page.getByRole("spinbutton")).toHaveValue("5");
});

test("the email has the right items and totals in both languages, and pressing it keeps the cart", async ({ page }) => {
  await editProducts(([first]) => (first!.name = { en: "Maple & salt #1", fr: "Érable & sel n° 1" }));
  await openCart(page, [line("chocolate-chip", 2)]);
  const english = await emailOf(page, "Order by email");
  expect(english.href).toMatch(/^mailto:orders@example\.com\?subject=/);
  expect(english.subject).toBe("Order request: Cookie Shop");
  expect(english.body.split("\r\n")).toEqual([
    "2 × Maple & salt #1, Box of 6 (CHOC-06): $36.00", "", "Subtotal: $36.00", "Shipping: $10.00", "Total (CAD): $46.00", "", "Name:", "", "Delivery address:", "", "Phone:", "",
  ]);
  await expect(page.getByRole("link", { name: EMAIL })).toBeVisible();
  await page.goto("/fr/cart");
  const french = await emailOf(page, "Commander par courriel");
  expect(french.subject).toBe("Demande de commande : Cookie Shop");
  expect(french.body).toContain("2 × Érable & sel n° 1, Boîte de 6 (CHOC-06) : 36,00\u00a0$");
  await expect(lines(page)).toHaveCount(1);
});

test("30 different lines still give a usable email, and the copy has all of them", async ({ page, context }) => {
  const many = Array.from({ length: 30 }, (_, index) => product(`p${index + 1}`, [variant(`v${index + 1}`, 1000, 1000)], { name: { en: `Cookie number ${index + 1} with a name`, fr: "" } }));
  await edit<{ collections: { productIds: string[] }[] }>("collections.json", ({ collections }) => (collections[0]!.productIds = []));
  await editProducts((products) => products.splice(0, products.length, ...many));
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await openCart(page, many.map(({ id, variants }) => ({ productId: id, variantId: variants[0]!.id, quantity: 1 })));
  await expect(lines(page)).toHaveCount(30);
  const { href, body } = await emailOf(page, "Order by email");
  expect(href.length).toBeLessThanOrEqual(1800);
  expect(body).toMatch(/And \d+ more items\. See the full list below\./);
  expect(body).toContain("Total (CAD): $300.00");
  await expect(page.getByText(/^Your order is long/)).toBeVisible();
  await button(page, "Copy order").click();
  await expect(page.getByText("Copied", { exact: true })).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain("Cookie number 30 with a name (V30): $10.00");
  // A browser that refuses: the text is there to select.
  await page.evaluate(() => (navigator.clipboard.writeText = () => Promise.reject(new Error("no"))));
  await button(page, "Copy order").click();
  await expect(page.getByRole("textbox", { name: "Select this text and copy it:" })).toHaveValue(/Cookie number 30/);
});

test("nothing runs off a phone's screen", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await openCart(page, [line("chocolate-chip", 99, "twelve"), line("deleted")], "/fr/cart");
  await expect(lines(page)).toHaveCount(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  expect(await axe(page)).toEqual([]);
});

test("in the editor the cart holds examples, and its settings reach the store", async ({ page }) => {
  await openCart(page, [line("ginger-snap", 7)]);
  await openEditor(page, "/editor?page=template:cart");
  const cart = inPreview(page, "Cart-start");
  await expect(cart.locator('[data-part="line"]')).toHaveCount(2);
  await page.getByLabel("Shown in the preview").selectOption({ label: "Empty" });
  await expect(cart.getByText("Your cart is empty.")).toBeVisible();
  await page.getByLabel("Shown in the preview").selectOption({ label: "With products" });
  await cart.getByRole("heading", { level: 1 }).click();
  await settings(page).getByRole("group", { name: "Order by email" }).getByText("No", { exact: true }).click();
  await expect(cart.getByRole("link", { name: "Order by email" })).toHaveCount(0);
  await saveNow(page);
  expect((await saved("templates/cart.json")).modules[0].props).toMatchObject({ showEmail: "no", showNote: "yes" });
  await page.goto("/en/cart");
  await expect(lines(page)).toHaveCount(1);
  await expect(page.getByRole("spinbutton")).toHaveValue("7");
  await expect(page.getByText("Online checkout is coming soon.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Order by email" })).toHaveCount(0);
});
