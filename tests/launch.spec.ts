import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { button, inPreview, openEditor, resetStore, saveNow, settings, STORE, writeStore } from "./helpers/browser";

test.beforeEach(resetStore);

type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- tests reach into files freely
async function editFile(file: string, change: (json: Json) => void) {
  const path = `${STORE}/content/${file}`;
  const json = JSON.parse(await readFile(path, "utf8")) as Json;
  change(json);
  await writeStore(path, `${JSON.stringify(json, null, 2)}\n`);
}
const axe = async (page: Page) => (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html.slice(0, 160))]);

/** One of each kind of page. */
const PAGES = ["", "shipping", "privacy", "products/chocolate-chip", "collections/cookies", "cart", "search?q=e", "no-such-page"];
const FILES = ["pages/home", "pages/shipping", "pages/privacy", "templates/product", "templates/collection", "templates/cart", "templates/search", "templates/not-found"];

for (const scheme of ["plain", "tint", "dark"]) {
  test(`axe finds nothing on any page type, in both languages: ${scheme}`, async ({ page }) => {
    test.setTimeout(180_000);
    const paint = (modules: Json[]) => modules.forEach((band) => (band.props.style = { ...band.props.style, scheme }));
    for (const file of FILES) await editFile(`${file}.json`, (json) => paint(json.modules));
    await editFile("layout.json", (layout) => paint([...layout.before, ...layout.after]));
    for (const language of ["en", "fr"]) {
      for (const path of PAGES) {
        await page.goto(`/${language}/${path}`);
        const where = `/${language}/${path} ${scheme}`;
        await expect(page.locator("h1"), where).toHaveCount(1);
        await expect(page.locator("main [data-scheme], [data-module][data-scheme]").first(), where).toHaveAttribute("data-scheme", scheme);
        expect(await axe(page), where).toEqual([]);
      }
    }
  });
}

test("a wrong address answers 404 with the store's own page, in the visitor's language", async ({ page }) => {
  for (const [address, lands, language, title] of [
    ["/nope", "/en/nope", "en", "We cannot find this page"],
    ["/old-shop.html", "/en/old-shop.html", "en", "We cannot find this page"],
    ["/fr/nope", "/fr/nope", "fr", "Cette page est introuvable"],
    ["/fr/products/nope", "/fr/products/nope", "fr", "Cette page est introuvable"],
    ["/en/collections/cookies/page/99", "/en/collections/cookies/page/99", "en", "We cannot find this page"],
  ] as const) {
    const answer = await page.goto(address);
    expect(answer!.status(), address).toBe(404);
    await expect(page).toHaveURL(lands);
    await expect(page.locator("html")).toHaveAttribute("lang", language);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
    await expect(page).toHaveTitle(`${title} | Cookie Shop`);
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
  }
  await page.getByRole("main").getByRole("link", { name: "Back to the home page" }).click();
  await expect(page).toHaveURL("/en");
});

test("search engines get a title, a description, one address and a photo for each page", async ({ page, request }) => {
  const head = async (address: string) => {
    await page.goto(address);
    const content = async (selector: string, name = "content") => (await page.locator(selector).count()) ? page.locator(selector).first().getAttribute(name) : null;
    const path = async (selector: string, name?: string) => { const value = await content(selector, name); return value && new URL(value).pathname; };
    return { title: await page.title(), description: await content('meta[name="description"]'), canonical: await path('link[rel="canonical"]', "href"), image: await path('meta[property="og:image"]'), robots: await content('meta[name="robots"]') };
  };
  // Nothing is written for search engines on this page: its name, its first text, and no photo.
  expect(await head("/fr/shipping")).toMatchObject({ title: "Livraison | Cookie Shop", description: expect.stringMatching(/^À remplacer avant le lancement\./), canonical: "/fr/shipping", robots: null });
  expect(await head("/en")).toMatchObject({ canonical: "/en", image: expect.stringMatching(/^\/images\//), robots: null });
  expect(await head("/en/products/ginger-snap?variant=x")).toMatchObject({ canonical: "/en/products/ginger-snap", image: "/images/ginger-snap.svg", robots: null });
  expect(await head("/en/collections/cookies?sort=price-asc")).toMatchObject({ canonical: "/en/collections/cookies", robots: null });
  for (const address of ["/en/cart", "/en/search?q=e"]) expect((await head(address)).robots, address).toMatch(/noindex/);

  await page.goto("/en/products/ginger-snap");
  const data = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((text) => JSON.parse(text) as Json);
  expect(data.map((entry) => entry["@type"])).toEqual(["Product", "BreadcrumbList"]);
  expect(data[1]!.itemListElement.map(({ item }: Json) => new URL(item).pathname)).toEqual(["/en", "/en/collections/cookies", "/en/products/ginger-snap"]);

  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toMatch(/Sitemap: .*\/sitemap\.xml/);
  const listed = [...(await (await request.get("/sitemap.xml")).text()).matchAll(/<loc>([^<]*)<\/loc>/g)].map(([, address]) => new URL(address!).pathname);
  expect(listed).toEqual(expect.arrayContaining(["/en", "/fr", "/en/privacy", "/fr/products/ginger-snap", "/fr/collections/cookies"]));
  expect(listed.filter((path) => /editor|cart|search|\?|not-found/.test(path))).toEqual([]);
  expect(new Set(listed).size).toBe(listed.length);
  for (const path of listed) expect((await request.get(path)).status(), path).toBe(200);
});

test("a draft product is not in the sitemap", async ({ request }) => {
  await editFile("products.json", (json) => (json.products.find(({ id }: Json) => id === "ginger-snap").status = "draft"));
  // The development server may answer once more from the old list.
  await expect.poll(async () => (await (await request.get("/sitemap.xml")).text()).includes("ginger-snap"), { timeout: 20_000 }).toBe(false);
});

test("at 200% zoom nothing is cut off sideways, and the keyboard alone reaches the cart", async ({ page }) => {
  // 200% on a screen of 1280 by 800 leaves the page this much room.
  await page.setViewportSize({ width: 640, height: 400 });
  for (const path of PAGES) {
    await page.goto(`/fr/${path}`);
    await expect(page.locator("h1")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), path).toBeLessThanOrEqual(0);
  }

  await page.setViewportSize({ width: 1280, height: 800 });
  /** Tab until the wanted link or button has the focus, and see that the focus shows. */
  const tabTo = async (wanted: RegExp) => {
    for (let press = 0; press < 80; press++) {
      await page.keyboard.press("Tab");
      const focused = await page.evaluate(() => {
        const element = document.activeElement as HTMLElement;
        const style = getComputedStyle(element);
        return { text: `${element.getAttribute("aria-label") ?? ""} ${element.textContent}`, shows: element === document.body || style.outlineStyle !== "none" || style.boxShadow !== "none" };
      });
      expect(focused.shows, `focus shows on "${focused.text}"`).toBe(true);
      if (wanted.test(focused.text)) return;
    }
    throw new Error(`The keyboard never reached ${wanted}`);
  };
  await page.goto("/en/collections/cookies");
  await tabTo(/Ginger snap/i);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/products\/ginger-snap/);
  await page.waitForLoadState("networkidle"); // the development server is slow to make the buttons work
  await tabTo(/Add to cart/);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main").getByRole("link", { name: "View cart" })).toBeVisible();
  await tabTo(/View cart/);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/en\/cart/);
  await expect(page.locator('[data-part="line"]')).toHaveCount(1);
});

test("the launch list names what is left, opens its page, and gets shorter", async ({ page }) => {
  await openEditor(page);
  const dialog = page.getByRole("dialog", { name: "Before launch" });
  const open = async () => {
    await page.getByText("Shop", { exact: true }).first().click();
    await button(page, "Before launch").click();
    await expect(dialog).toBeVisible();
  };
  await open();
  await expect(dialog.getByRole("listitem")).toHaveCount(4);
  const axeIn = async () => (await new AxeBuilder({ page }).include("dialog").withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations.map(({ id }) => id);
  expect(await axeIn()).toEqual([]);
  await dialog.getByRole("listitem").filter({ hasText: "Terms" }).getByRole("button").click();
  await expect(page.getByLabel("Page", { exact: true })).toHaveValue("terms");

  await inPreview(page, "Text-terms").click();
  for (const name of ["Text (English)", "Text (French)"]) {
    await settings(page).getByRole("textbox", { name, exact: true }).click();
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.type("Ours");
  }
  await open();
  await expect(dialog.getByRole("listitem")).toHaveCount(3);
  await expect(dialog.getByRole("listitem").filter({ hasText: "Terms" })).toHaveCount(0);
});

test("the editor warns about a page without a main title, or with two", async ({ page }) => {
  await editFile("pages/terms.json", (json) => json.modules[0].props.blocks.shift());
  await editFile("pages/returns.json", (json) => json.modules[0].props.blocks.push({ ...json.modules[0].props.blocks[0], props: { ...json.modules[0].props.blocks[0].props, id: "Heading-two" } }));
  const openPage = (label: string) => page.getByLabel("Page", { exact: true }).selectOption({ label });
  await openEditor(page, "/editor?page=terms");
  await expect(settings(page).getByText("This page has no main title.", { exact: false })).toBeVisible();
  await openPage("Returns");
  await expect(settings(page).getByText("This page has more than one main title.", { exact: false })).toBeVisible();
  await openPage("Shipping");
  await expect(settings(page).getByText("main title", { exact: false })).toHaveCount(0);
});

test("the owner changes the page for wrong addresses", async ({ page }) => {
  await openEditor(page, "/editor?page=template:not-found");
  await expect(settings(page).getByText("Visitors see this when an address leads nowhere.")).toBeVisible();
  await inPreview(page, "NotFoundMessage-start").click();
  await settings(page).getByRole("textbox", { name: "Heading (English)", exact: true }).fill("Crumbs!");
  await expect(inPreview(page, "NotFoundMessage-start").getByRole("heading")).toHaveText("Crumbs!");
  await saveNow(page);
  await page.goto("/en/nope");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Crumbs!");
});

test("a hidden page opens, but no search finds it; the icon of the theme is in the browser's tab", async ({ page, request }) => {
  await editFile("pages/shipping.json", (json) => (json.hidden = true));
  await editFile("theme.json", (json) => (json.logo.icon = { src: "/images/cookies.svg", alt: {}, decorative: true, width: 440, height: 400 }));
  await expect.poll(async () => (await (await request.get("/sitemap.xml")).text()).includes("/en/shipping"), { timeout: 20_000 }).toBe(false);
  expect(await (await request.get("/en/search-index.json")).text()).not.toContain("page:shipping");
  await page.goto("/en/shipping");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Shipping");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute("href", /cookies\.svg/);
});
