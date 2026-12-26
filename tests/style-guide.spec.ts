import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { FONT_FILES } from "../builder/store/fonts";
import { button, openEditor, resetStore, STORE, writeStore } from "./helpers/browser";
import { review, reviewsFile } from "./helpers/reviews";

test.beforeEach(resetStore);

/** Those that stand in a module of the guide. */
const BLOCKS = "text button heading image icon divider spacer shipping-rates video logo menu language-switcher country-switcher search cart-link social-links question testimonial slide collection-card product-images product-title product-rating product-price option-picker quantity add-to-cart product-description extra-details product-sku".split(" ");
const MODULES = "announcement-bar header hero image-with-text rich-text multicolumn faq testimonials slideshow gallery video-section custom-section featured-products collection-list product-details product-reviews related-products collection-grid cart search-results not-found-message footer".split(" ");

test("the style guide draws every module, block, font and icon, and asks no other site for anything", async ({ page, baseURL }) => {
  const others: string[] = [];
  const errors: string[] = [];
  page.on("request", (request) => void ([baseURL!, "blob:", "data:"].some((start) => request.url().startsWith(start)) || others.push(request.url())));
  page.on("pageerror", ({ message }) => errors.push(message));
  await writeStore(`${STORE}/content/reviews.json`, reviewsFile([review("r1", "chocolate-chip", 4)]));
  await openEditor(page);
  await button(page, "Theme").click();
  const [guide] = await Promise.all([page.context().waitForEvent("page"), page.getByRole("link", { name: "Open the style guide in a new tab" }).click()]);
  await expect(guide).toHaveURL("/editor/style-guide");

  await page.goto("/editor/style-guide");
  await expect(page.getByRole("heading", { level: 1, name: "Style guide" })).toBeVisible({ timeout: 20_000 });
  const missing = (kind: string, names: string[]) => page.evaluate(([attribute, all]) => (all as string[]).filter((name) => !document.querySelector(`[data-guide-module] [data-${attribute}="${name}"]`)), [kind, names] as const);
  await expect.poll(() => missing("module", MODULES)).toEqual([]);
  expect(await missing("block", BLOCKS)).toEqual([]);
  for (const { name } of Object.values(FONT_FILES)) await expect(page.getByRole("region", { name: "Fonts" }).getByRole("heading", { name, exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Formatted text and buttons" }).locator("ul ul, ol ol")).toHaveCount(6);

  // Prices of one country, and the size a product's name has in the store.
  await expect(page.locator('[data-guide-module="ProductDetails"]').getByText("$14.00")).toBeHidden();
  const nameSize = () => page.locator('[data-module="collection-grid"]').getByRole("heading", { name: "Chocolate chip" }).evaluate((element) => getComputedStyle(element).fontSize);
  const inGuide = await nameSize();

  // One choice shows every module in other colours.
  await page.getByLabel("Colours of the modules").selectOption({ label: "Dark" });
  await expect(page.locator('[data-guide-module="Faq"] [data-module="faq"]')).toHaveAttribute("data-scheme", "dark");
  await page.goto("/en/collections/cookies");
  expect(inGuide).toBe(await nameSize());
  expect([others, errors]).toEqual([[], []]);
});

test("the guide itself passes the accessibility rules, speaks the editor's language and fits a phone", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("openstall:language", "zz"));
  await page.goto("/editor/style-guide");
  await expect(page.getByRole("heading", { level: 1 }).first()).toHaveText("⟦Style guide⟧", { timeout: 20_000 });
  const plain = await page.evaluate(() => {
    const found: string[] = [];
    const walker = document.createTreeWalker(document.querySelector("main")!, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const { parentElement, textContent } = walker.currentNode;
      if (!parentElement!.closest("[data-item], code, style") && /\p{L}/u.test(textContent!.replace(/⟦[^⟦⟧]*⟧/g, "").replace(/⟦[^⟦⟧]*⟧/g, ""))) found.push(textContent!);
    }
    return found;
  });
  expect(plain.filter((text) => !Object.values(FONT_FILES).some(({ name }) => name === text))).toEqual([]);
  // "zz" is no real language, which the rules would notice.
  await page.evaluate(() => (localStorage.setItem("openstall:language", "fr"), window.dispatchEvent(new Event("openstall:language-changed"))));
  await expect(page.getByRole("heading", { level: 1 }).first()).toHaveText("Guide de style");
  await expect(page.locator('[data-item="guide-heading-60"]')).toHaveAttribute("lang", "fr");
  // The examples repeat landmarks and headings on purpose, and are tested where they belong.
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).exclude("[data-guide-module] [data-module]").analyze();
  expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html.slice(0, 160))])).toEqual([]);
  await page.setViewportSize({ width: 360, height: 800 });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});
