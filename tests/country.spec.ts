import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { button, drag, openEditor, resetStore, saved, saveNow } from "./helpers/browser";

test.beforeEach(resetStore);

const dialog = (page: Page) => page.getByRole("dialog");
async function openShop(page: Page, screen: "Menus" | "Store settings") {
  await page.getByText("Shop", { exact: true }).click();
  await button(page, screen).click();
  await expect(dialog(page)).toBeVisible();
}
const box = (page: Page, name: string) => dialog(page).getByRole("textbox", { name, exact: true });
const country = (page: Page) => page.getByRole("combobox", { name: "Country" });
/** What <Price> draws, as price.test.tsx says, put in a real page. */
const addPrices = (page: Page) =>
  page.evaluate(() => document.querySelector("footer")!.insertAdjacentHTML("beforeend", '<p id="prices"><span data-currency="CAD">$18.00</span><span data-currency="USD">$14.00</span> <span data-currency="CAD">$32.00</span><span data-currency="USD">$25.00</span></p>'));

test("the country changes every price at once, stays after a reload, and leaves the language alone", async ({ page }) => {
  await page.goto("/fr/shipping");
  // React must have taken over the page, or it would throw away what the test adds.
  await expect(page.getByRole("combobox", { name: "Pays" })).toBeVisible();
  await addPrices(page);
  await expect(page.locator("#prices")).toHaveText("$18.00 $32.00", { useInnerText: true });
  await page.getByRole("combobox", { name: "Pays" }).selectOption("US");
  await expect(page.locator("#prices")).toHaveText("$14.00 $25.00", { useInnerText: true });
  await expect(page.locator("#prices")).toMatchAriaSnapshot("- paragraph: $14.00 $25.00");
  await page.reload();
  await expect(page.getByRole("combobox", { name: "Pays" })).toHaveValue("US");
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await expect(page).toHaveURL(/\/fr\/shipping$/);
});

test("the saved country is known before the page's own scripts, so no other price can show first", async ({ page }) => {
  await page.goto("/en");
  await page.waitForLoadState("networkidle");
  await country(page).selectOption("US");
  // Only the page itself arrives: nothing of React runs.
  await page.route("**/_next/static/**/*.js*", (route) => route.abort());
  await page.goto("/en", { waitUntil: "domcontentloaded" });
  await addPrices(page);
  await expect(page.locator("#prices")).toHaveText("$14.00 $25.00", { useInnerText: true });
  expect(await page.evaluate(() => document.head.querySelector("script:not([src])")!.compareDocumentPosition(document.body) & Node.DOCUMENT_POSITION_FOLLOWING)).toBeTruthy();
  // The menu would still name the default country, so it waits.
  await expect(page.locator('[data-item="CountrySwitcher-header"] select')).toBeHidden();
});

test("two tabs change together, and a page works with storage blocked", async ({ page, context }) => {
  await page.goto("/en");
  const other = await context.newPage();
  await other.goto("/en/terms");
  await country(other).selectOption("US");
  await expect(country(page)).toHaveValue("US");

  const blocked = await context.newPage();
  await blocked.addInitScript(() => Object.defineProperty(window, "localStorage", { get: () => { throw new DOMException("blocked", "SecurityError"); } }));
  const errors: string[] = [];
  blocked.on("pageerror", ({ message }) => errors.push(message));
  await blocked.goto("/en");
  await expect(country(blocked)).toHaveValue("CA");
  await country(blocked).selectOption("US");
  await expect(blocked.locator("html")).toHaveAttribute("data-country", "US");
  expect(errors).toEqual([]);
});

test("a menu gets a link to a product, a dropdown and a new order, by button and by dragging", async ({ page }) => {
  await openEditor(page);
  await openShop(page, "Menus");
  await button(page, "Add a link").click();
  const rows = dialog(page).locator("li[data-depth]");
  await expect(rows).toHaveCount(3);
  await rows.nth(2).getByRole("textbox", { name: "Label (English)" }).fill("Ginger");
  await rows.nth(2).getByRole("button", { name: "Choose where it leads" }).click();
  await expect(rows.nth(2).getByRole("searchbox")).toBeFocused();
  await rows.nth(2).getByRole("searchbox").fill("ging");
  await button(page, "Product: Ginger snap").click();
  await expect(rows.nth(2).getByRole("button", { name: "Choose where it leads" })).toBeFocused();
  await button(page, "Put Ginger into the dropdown of the link above").click();
  await expect(rows.nth(2)).toHaveAttribute("data-depth", "1");
  await drag(page, rows.nth(0).getByTitle("Drag to move"), rows.nth(1), 30);
  await expect(rows.first().getByRole("textbox", { name: "Label (English)" })).toHaveValue("Shipping");
  await button(page, "Move Home up").click();
  await button(page, "Move Shipping up").click();
  const { violations } = await new AxeBuilder({ page }).include("dialog").withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html.slice(0, 160))])).toEqual([]);
  await button(page, "Close").click();
  await saveNow(page);
  const [main] = (await saved("site.json")).menus;
  expect(main.links.map(({ id }: { id: string }) => id)).toEqual(["link-shipping", "link-home"]);

  await page.goto("/en");
  const more = page.locator("header summary[aria-label='More in Shipping']");
  await more.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("header").getByRole("link", { name: "Ginger" })).toHaveAttribute("href", "/en/products/ginger-snap");
  await page.setViewportSize({ width: 360, height: 700 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
});

test("an address that is not safe is refused in the form and by the server", async ({ page }) => {
  await openEditor(page);
  await openShop(page, "Menus");
  const row = dialog(page).locator("li[data-depth]").first();
  await row.getByRole("button", { name: "Choose where it leads" }).click();
  await row.getByRole("textbox", { name: "Or type an address" }).fill("javascript:alert(1)");
  await expect(row.getByText("Use an address that starts with")).toBeVisible();
  await expect(row.getByText("Page: Home", { exact: true }).first()).toBeVisible();
  // Escape closes the list and leaves the window open.
  await page.keyboard.press("Escape");
  await expect(row.getByRole("searchbox")).toHaveCount(0);
  await expect(dialog(page)).toBeVisible();
  await expect(button(page, "Changes (0)")).toBeAttached();

  const { revision } = await (await page.request.get("/api/editor/content")).json();
  const site = await saved("site.json");
  site.menus[0].links[0].link = { kind: "url", url: "javascript:alert(1)" };
  const answer = await page.request.post("/api/editor/save", { headers: { origin: new URL(page.url()).origin }, data: { base: revision, changes: [{ path: "content/site.json", content: JSON.stringify(site) }] } });
  expect(answer.status()).toBe(422);
  expect(await answer.text()).toContain("must start with https:, mailto: or tel:");
  expect((await saved("site.json")).menus[0].links[0].link).toEqual({ kind: "page", pageId: "home" });
});

test("deleting a page that is in a menu says so, and the store leaves the link out", async ({ page }) => {
  await openEditor(page);
  await button(page, "Pages").click();
  await dialog(page).getByLabel("Name").fill("Our story");
  await button(page, "Create page").click();
  await openShop(page, "Menus");
  await button(page, "Add a link").click();
  const row = dialog(page).locator("li[data-depth]").last();
  await row.getByRole("textbox", { name: "Label (English)" }).fill("Story");
  await row.getByRole("button", { name: "Choose where it leads" }).click();
  await button(page, "Page: Our story").click();
  await button(page, "Close").click();
  await saveNow(page);
  await page.goto("/en");
  await expect(page.locator("header").getByRole("link", { name: "Story" })).toBeVisible();

  await openEditor(page);
  let asked = "";
  page.once("dialog", (question) => ((asked = question.message()), void question.accept()));
  await button(page, "Pages").click();
  await button(page, "Delete Our story").click();
  expect(asked).toContain("The menu “Main”");
  await button(page, "Close").click();
  await saveNow(page);
  await page.goto("/en");
  await expect(page.locator("header").getByRole("link", { name: "Home" })).toBeVisible();
  await expect(page.locator("header").getByRole("link", { name: "Story" })).toHaveCount(0);
});

test("store settings are checked, saved, and used by the store", async ({ page }) => {
  await openEditor(page);
  await openShop(page, "Store settings");
  await box(page, "Store name").fill("Biscuit Shop");
  await box(page, "Contact email").fill("hello@");
  await expect(dialog(page).getByText("Use an address such as")).toBeVisible();
  await dialog(page).getByRole("radio", { name: "United States (USD)" }).check();
  await box(page, "Shipping cost in USD").fill("7.50");
  await box(page, "Free shipping from, in USD").fill("");
  await box(page, "Free shipping from, in CAD").fill("0");
  for (const [bad, message] of [["cart", "The store uses this address itself"], ["terms", "Another page has this address"], ["No good", "Use only lower-case"]] as const) {
    await box(page, "Old address, such as old-page").fill(bad);
    await expect(dialog(page).getByText(message)).toBeVisible();
    await expect(button(page, "Add an old address")).toBeDisabled();
  }
  await box(page, "Old address, such as old-page").fill("/cookies");
  await button(page, "Add an old address").click();
  const redirect = dialog(page).getByRole("group", { name: "/cookies leads to" });
  await redirect.getByRole("button", { name: "Choose where it leads" }).click();
  await redirect.getByRole("textbox", { name: "Or type an address" }).fill("https://example.com/cookies");
  await redirect.getByRole("checkbox").check();
  const { violations } = await new AxeBuilder({ page }).include("dialog").withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html.slice(0, 160))])).toEqual([]);
  await button(page, "Close").click();
  await button(page, "Save").click();
  await expect(page.getByRole("alert").filter({ hasText: "nothing was saved" })).toContainText("Store settings: Contact email");
  await openShop(page, "Store settings");
  await expect(box(page, "Contact email")).toHaveValue("hello@");
  await box(page, "Contact email").fill("hello@example.com");
  await button(page, "Close").click();
  await saveNow(page);

  expect(await saved("site.json")).toMatchObject({
    name: "Biscuit Shop", email: "hello@example.com", countries: { default: "US" },
    shipping: { CAD: { flat: 1000, freeFrom: 0 }, USD: { flat: 750, freeFrom: null } },
    redirects: [{ from: "cookies", to: { kind: "url", url: "https://example.com/cookies", newTab: true } }],
  });
  await page.goto("/en");
  await expect(page).toHaveTitle("Biscuit Shop");
  await expect(country(page)).toHaveValue("US");
  await addPrices(page);
  await expect(page.locator("#prices")).toHaveText("$14.00 $25.00", { useInnerText: true });
  // The development server takes a moment to know a new address.
  await expect.poll(async () => (await page.request.get("/en/cookies", { maxRedirects: 0 })).headers().location).toBe("https://example.com/cookies");
});
