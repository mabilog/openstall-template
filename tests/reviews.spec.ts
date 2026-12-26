import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import type { Item, Review, ThemeFile } from "../builder/content/schemas";
import { button, inPreview, openEditor, resetStore, saved, saveNow, settings, STORE, writeStore } from "./helpers/browser";
import { PHOTO, review, reviewsFile } from "./helpers/reviews";

test.beforeEach(resetStore);

const write = (reviews: Review[]) => writeStore(`${STORE}/content/reviews.json`, reviewsFile(reviews));
async function edit<T>(file: string, change: (json: T) => void) {
  const json = JSON.parse(await readFile(`${STORE}/content/${file}`, "utf8")) as T;
  change(json);
  await writeStore(`${STORE}/content/${file}`, `${JSON.stringify(json, null, 2)}\n`);
}
const COOKIE = "/en/products/chocolate-chip";
const section = (page: Page) => page.locator('[data-module="product-reviews"]');
const shown = (page: Page) => section(page).locator('[data-part="review"]');
const rating = (page: Page) => page.locator('[data-item="ProductRating-start"]');
const second = { ...PHOTO, src: "/images/oat-and-raisin.svg" };
const axe = async (page: Page, part = "body") => (await new AxeBuilder({ page }).include(part).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html.slice(0, 160))]);
const forty = Array.from({ length: 40 }, (_, index) => review(`r${index + 1}`, "chocolate-chip", ((index % 5) + 1) as Review["rating"], { createdAt: `2026-0${(index % 9) + 1}-10` }));

test("without reviews it says so, and shows no stars anywhere", async ({ page }) => {
  await edit<ThemeFile>("theme.json", (theme) => (theme.cards = { stars: true }));
  await page.goto(COOKIE);
  await expect(section(page).getByText("No reviews yet.")).toBeVisible();
  await expect(page.getByRole("img", { name: /out of 5 stars/ })).toHaveCount(0);
  await expect(rating(page)).toBeHidden();
  expect(await page.locator('script[type="application/ld+json"]').first().textContent()).not.toContain("aggregateRating");
  expect(await axe(page)).toEqual([]);
});

test("the average agrees on the page, on the card and for search engines", async ({ page }) => {
  await edit<ThemeFile>("theme.json", (theme) => (theme.cards = { stars: true }));
  await write([review("a", "chocolate-chip", 5), review("b", "chocolate-chip", 4), review("c", "chocolate-chip", 4), review("d", "ginger-snap", 1)]);
  await page.goto(COOKIE);
  await expect(rating(page).getByRole("img", { name: "4.3 out of 5 stars" })).toBeVisible();
  await expect(rating(page)).toContainText("Reviews: 3");
  await expect(section(page).locator('[data-part="summary"]').getByRole("img", { name: "4.3 out of 5 stars" })).toBeVisible();
  await expect(section(page).locator('[data-part="bars"] li')).toHaveText(["1", "2", "0", "0", "0"]);
  const data = JSON.parse((await page.locator('script[type="application/ld+json"]').first().textContent())!);
  expect(data.aggregateRating).toMatchObject({ ratingValue: 4.3, reviewCount: 3 });
  await rating(page).getByRole("link").click();
  await expect(section(page)).toBeInViewport();
  await page.goto("/fr/collections/cookies");
  await expect(page.locator('[data-part="card"]').first().getByRole("img", { name: "4,3 étoiles sur 5" })).toBeVisible();
  // Oat and raisin has no reviews.
  await expect(page.locator('[data-part="card"] [data-part="rating"]')).toHaveCount(2);
  expect(await axe(page)).toEqual([]);
  await edit<ThemeFile>("theme.json", (theme) => delete theme.cards);
  await page.goto("/en/collections/cookies");
  await expect(page.locator('[data-part="card"] [data-part="rating"]')).toHaveCount(0);
});

test("what a stranger wrote is plain text, in its own language", async ({ page }) => {
  const text = "<script>window.hacked = 1</script> <b>Bold</b>\nVoir https://example.com/";
  await write([review("a", "chocolate-chip", 3, { name: "<i>Zoé</i>", text, language: "fr" })]);
  await page.goto(COOKIE);
  const words = shown(page).locator("[lang=fr]");
  expect(await words.textContent()).toBe(text);
  await expect(shown(page)).toContainText("<i>Zoé</i>");
  await expect(shown(page).locator("a, b, i, script")).toHaveCount(0);
  expect(await page.evaluate(() => "hacked" in window)).toBe(false);
  await page.goto("/fr/products/chocolate-chip");
  await expect(shown(page)).toHaveCount(1);
  await expect(shown(page)).toContainText("1 mai 2026");
});

test("of 40 reviews the first few show, and Show more works by keyboard", async ({ page }) => {
  await write(forty);
  await edit<{ modules: Item[] }>("templates/product.json", ({ modules }) => (modules.find(({ type }) => type === "ProductReviews")!.props.first = 12));
  await page.goto(COOKIE);
  await expect(shown(page)).toHaveCount(12);
  // Newest first.
  await expect(shown(page).first()).toContainText("September 10, 2026");
  await button(page, "Show more reviews").focus();
  await page.keyboard.press("Enter");
  await expect(shown(page)).toHaveCount(24);
  expect(await page.evaluate(() => [...document.activeElement!.parentElement!.children].indexOf(document.activeElement!))).toBe(12);
  await button(page, "Show more reviews").press("Enter");
  await button(page, "Show more reviews").press("Enter");
  await expect(shown(page)).toHaveCount(40);
  await expect(button(page, "Show more reviews")).toHaveCount(0);
  expect(await axe(page)).toEqual([]);
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/fr/products/chocolate-chip");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("a photo opens larger, with next, previous and close", async ({ page }) => {
  await write([review("a", "chocolate-chip", 5, { name: "Ana", photos: [PHOTO, second] })]);
  await page.goto(COOKIE);
  await button(page, "Photo 1 from Ana’s review").focus();
  await page.keyboard.press("Enter");
  const large = page.getByRole("dialog");
  await expect(large.getByRole("img")).toHaveAttribute("src", /ginger-snap/);
  await expect(large.getByRole("img")).toBeInViewport({ ratio: 1 });
  await button(page, "Next photo").last().click();
  await expect(large.getByRole("img")).toHaveAttribute("src", /oat-and-raisin/);
  await page.keyboard.press("ArrowLeft");
  await expect(large.getByRole("img")).toHaveAttribute("src", /ginger-snap/);
  expect(await axe(page)).toEqual([]);
  await large.getByRole("button", { name: "Close" }).click();
  await expect(large).toHaveCount(0);
  await expect(button(page, "Photo 1 from Ana’s review")).toBeFocused();
});

test("an owner finds and deletes a review, and a photo of one goes from the store with it", async ({ page }) => {
  const own = { ...PHOTO, src: "/images/from-a-shopper-0a1b2c3d4e.svg" };
  await writeStore(`${STORE}/public${own.src}`, await readFile(`${STORE}/public${PHOTO.src}`));
  await write([review("a", "chocolate-chip", 5, { name: "Ana", photos: [own] }), review("b", "ginger-snap", 1, { name: "Ben" }), review("c", "deleted", 1, { name: "Cleo" })]);
  page.on("dialog", (question) => void question.accept());
  await openEditor(page, "/editor?page=template:product");
  await expect(inPreview(page, "ProductReviews-start").locator('[data-part="review"]')).toHaveCount(1);
  await page.getByText("Shop", { exact: true }).click();
  await button(page, "Reviews").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("status")).toHaveText("Shown: 3");
  await dialog.getByLabel("Stars").selectOption("1");
  await expect(dialog.getByRole("status")).toHaveText("Shown: 2");
  await dialog.getByLabel("Product").selectOption({ label: "A product that no longer exists" });
  await expect(dialog.getByRole("listitem")).toHaveCount(1);
  expect(await axe(page, "dialog[open]")).toEqual([]);
  await button(page, "Delete the review by Cleo").click();
  await dialog.getByLabel("Product").selectOption("");
  await dialog.getByLabel("Stars").selectOption("");
  await button(page, "Delete photo 1 from the review by Ana").click();
  await expect(dialog.getByRole("status")).toHaveText("Shown: 2");
  await button(page, "Close").click();
  await saveNow(page);
  expect((await saved("reviews.json")).reviews.map(({ id, photos }: Review) => [id, photos.length])).toEqual([["a", 0], ["b", 0]]);
  await expect(readFile(`${STORE}/public${own.src}`)).rejects.toThrow();
});

test("the owner's settings of the module, and stars on cards, reach the store", async ({ page }) => {
  await write([review("a", "chocolate-chip", 5, { photos: [PHOTO] })]);
  await openEditor(page, "/editor?page=template:product");
  const module_ = inPreview(page, "ProductReviews-start");
  await module_.getByRole("heading", { level: 2 }).click();
  await settings(page).getByRole("group", { name: "Photos" }).getByText("No", { exact: true }).click();
  await settings(page).getByRole("group", { name: "A bar for each number of stars" }).getByText("No", { exact: true }).click();
  await expect(module_.locator('[data-part="bars"]')).toHaveCount(0);
  await button(page, "Theme").click();
  await page.getByLabel("Show stars and the number of reviews").check();
  await button(page, "Close").click();
  await saveNow(page);
  expect((await saved("theme.json")).cards).toEqual({ stars: true });
  await page.goto(COOKIE);
  await expect(shown(page)).toHaveCount(1);
  await expect(shown(page).getByRole("button")).toHaveCount(0);
});
