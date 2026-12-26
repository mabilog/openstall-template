import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { button, openEditor, resetStore, saved, saveNow, STORE, writeStore } from "./helpers/browser";

test.beforeEach(resetStore);

test("a draft product's address is not found, and its name is nowhere on the site", async ({ page }) => {
  const path = `${STORE}/content/products.json`;
  const file = JSON.parse(await readFile(path, "utf8")) as { products: { slug: string; status: string }[] };
  file.products[0]!.status = "draft";
  await writeStore(path, JSON.stringify(file));
  for (const locale of ["en", "fr"]) {
    expect((await page.goto(`/${locale}/products/${file.products[0]!.slug}`))?.status()).toBe(404);
    expect((await page.goto(`/${locale}/products/${file.products[1]!.slug}`))?.status()).toBe(200);
    expect(await page.content()).not.toContain(file.products[0]!.slug);
  }
  expect((await page.goto("/en"))?.status()).toBe(200);
  expect(await page.content()).not.toContain("Brown butter dough with dark chocolate.");
});

const dialog = (page: Page) => page.getByRole("dialog");
async function openShop(page: Page, screen: "Products" | "Collections") {
  await page.getByText("Shop", { exact: true }).click();
  await button(page, screen).click();
  await expect(dialog(page)).toBeVisible();
}
const box = (page: Page, name: string) => dialog(page).getByRole("textbox", { name, exact: true });
/** A small real photo, drawn by the browser. */
const png = (page: Page, colour: string) =>
  page.evaluate((fill) => {
    const canvas = Object.assign(document.createElement("canvas"), { width: 60, height: 40 });
    const context = canvas.getContext("2d")!;
    context.fillStyle = fill;
    context.fillRect(0, 0, 60, 40);
    return canvas.toDataURL("image/png").split(",")[1]!;
  }, colour);

test("an owner adds a fourth cookie with photos, two box sizes and both prices", async ({ page }) => {
  await openEditor(page);
  await openShop(page, "Products");
  await box(page, "Name of a new product").fill("Maple & nut");
  await dialog(page).getByRole("button", { name: "Add", exact: true }).click();
  await box(page, "Summary (English)").fill("Real maple syrup.");
  const files = await Promise.all(["#a50", "#5a0"].map(async (colour, index) => ({ name: `maple-${index}.png`, mimeType: "image/png", buffer: Buffer.from(await png(page, colour), "base64") })));
  await dialog(page).getByLabel("Add photos").setInputFiles(files);
  await expect(dialog(page).getByRole("group", { name: "Photo 2" })).toBeVisible();
  await button(page, "Move Photo 2 up").click();
  await button(page, "Add an option").click();
  await box(page, "Name of the option (English)").fill("Box size");
  await box(page, "Choice 1 (English)").fill("Box of 6");
  await button(page, "Add a choice").click();
  await box(page, "Choice 2 (English)").fill("Box of 12");
  await box(page, "Box of 6: Price in CAD").fill("19");
  await box(page, "Box of 6: Price in USD").fill("15.50");
  await box(page, "Box of 12: Price in CAD").fill("34,00");
  await expect(dialog(page).getByRole("row", { name: "Box of 12" })).toContainText("Not for sale in the USA");
  await box(page, "Box of 12: Price in USD").fill("27");
  await dialog(page).getByLabel("Box of 12: Photo").selectOption({ label: "Photo 2" });
  await dialog(page).getByRole("checkbox", { name: "All cookies" }).check();
  await dialog(page).getByRole("radio", { name: "In the store" }).check();
  await button(page, "Close").click();
  await saveNow(page);

  const [, , , maple] = (await saved("products.json")).products;
  expect(maple).toMatchObject({ slug: "maple-nut", status: "active", name: { en: "Maple & nut" }, publishedAt: expect.stringMatching(/^20/) });
  expect(maple.photos.map(({ src }: { src: string }) => src.replace(/-[0-9a-f]{10}.*/, ""))).toEqual(["/images/maple-1", "/images/maple-0"]);
  expect(maple.variants.map(({ price }: { price: unknown }) => price)).toEqual([{ CAD: 1900, USD: 1550 }, { CAD: 3400, USD: 2700 }]);
  expect(maple.variants.map(({ photo }: { photo?: string }) => photo)).toEqual([undefined, maple.photos[1].src]);
  expect((await saved("collections.json")).collections[0].productIds.at(-1)).toBe(maple.id);
});

test("a third box size keeps the prices, and removing one asks first and names it", async ({ page }) => {
  const before = (await saved("products.json")).products[0].variants;
  await openEditor(page);
  await openShop(page, "Products");
  await button(page, "Edit Chocolate chip").click();
  await button(page, "Add a choice").click();
  await box(page, "Choice 3 (English)").fill("Box of 40");
  await box(page, "Box of 40: Price in CAD").fill("90");
  await box(page, "Box of 40: Before, in CAD").fill("80");
  await expect(dialog(page).getByText("is not higher than the price")).toBeVisible();
  let asked = "";
  page.once("dialog", (question) => ((asked = question.message()), void question.dismiss()));
  await button(page, "Remove Box of 6").click();
  expect(asked).toContain("• Box of 6");
  await expect(box(page, "Box of 6: Price in CAD")).toHaveValue("18.00");
  page.once("dialog", (question) => void question.accept());
  await button(page, "Remove Box of 6").click();
  await expect(box(page, "Box of 6: Price in CAD")).toHaveCount(0);
  await button(page, "Close").click();
  await saveNow(page);
  const after = (await saved("products.json")).products[0].variants;
  expect(after[0]).toEqual(before[1]);
  expect(after[1].price).toEqual({ CAD: 9000, USD: null });
});

test("18,00 typed in the French editor is 1800, and a price that is none holds back Save", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("openstall:language", "fr"));
  await openEditor(page);
  await page.getByText("Boutique", { exact: true }).click();
  await button(page, "Produits").click();
  await button(page, "Modifier Ginger snap").click();
  const price = box(page, "Box of 6 : Prix en CAD");
  await expect(price).toHaveValue("18,00");
  await price.fill("18,005");
  await expect(dialog(page).getByText("Utilisez un prix comme 18,00.")).toBeVisible();
  await button(page, "Fermer").click();
  await button(page, "Enregistrer").click();
  await expect(page.getByRole("alert").filter({ hasText: "rien n’a été enregistré" })).toContainText("Box of 6 : Prix en CAD");
  await page.getByText("Boutique", { exact: true }).click();
  await button(page, "Produits").click();
  await button(page, "Modifier Ginger snap").click();
  await expect(price).toHaveValue("18,005");
  await price.fill("20,5");
  await box(page, "Box of 12 : Prix en CAD").fill("18,00");
  await button(page, "Fermer").click();
  await button(page, "Enregistrer").click();
  await expect(page.getByText(/^Enregistré à/)).toBeVisible();
  expect((await saved("products.json")).products[2].variants.map(({ price: { CAD } }: { price: { CAD: number } }) => CAD)).toEqual([2050, 1800]);
});

test("the form works with the keyboard alone, and passes the accessibility rules", async ({ page }) => {
  await openEditor(page);
  /** Presses Tab until the control with this name has the focus. */
  const reach = async (name: string | RegExp, key = "Tab") => {
    for (let press = 0; press < 90; press++) {
      const label = await page.evaluate(() => {
        const element = document.activeElement as HTMLInputElement | null;
        return element?.getAttribute("aria-label") ?? element?.labels?.[0]?.textContent ?? element?.textContent ?? "";
      });
      if (typeof name === "string" ? label.trim() === name : name.test(label.trim())) return;
      await page.keyboard.press(key);
    }
    throw new Error(`Tab never reached ${name}`);
  };
  await page.getByText("Shop", { exact: true }).focus();
  await page.keyboard.press("Enter");
  await reach("Products");
  await page.keyboard.press("Enter");
  await reach("Move Oat and raisin up");
  await page.keyboard.press("Enter");
  await expect(dialog(page).getByRole("button", { name: /^Edit / }).first()).toHaveText("Oat and raisin");
  await expect(button(page, "Move Oat and raisin up")).toBeFocused();
  await reach("Edit Ginger snap");
  await page.keyboard.press("Enter");
  await expect(button(page, "Back to the list")).toBeFocused();
  await reach("Name (English)");
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("Ginger");
  await reach("In the store");
  await page.keyboard.press("ArrowRight");
  await expect(dialog(page).getByRole("radio", { name: "Draft" })).toBeChecked();
  await reach("Box of 6: Price in USD");
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("12.25");
  await reach("Box of 6: Available");
  await page.keyboard.press("Space");
  await reach("Add a detail");
  await page.keyboard.press("Enter");
  await reach("All cookies");
  await page.keyboard.press("Space");
  await reach("Address");
  const { violations } = await new AxeBuilder({ page }).include("dialog").withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html.slice(0, 160))])).toEqual([]);
  await page.keyboard.press("Escape");
  await saveNow(page);
  const ginger = (await saved("products.json")).products.find(({ id }: { id: string }) => id === "ginger-snap");
  expect(ginger).toMatchObject({ name: { en: "Ginger" }, status: "draft", publishedAt: "2026-12-15", variants: [{ available: false, price: { USD: 1225 } }, {}], details: [{}, {}] });
  expect((await saved("collections.json")).collections[0].productIds).not.toContain("ginger-snap");
});

test("one product's changes can be dropped, a copy is a draft, and deleting says where it was shown", async ({ page }) => {
  await openEditor(page);
  await openShop(page, "Products");
  for (const name of ["Chocolate chip", "Ginger snap"]) {
    await button(page, `Edit ${name}`).click();
    await box(page, "Summary (English)").fill("New words");
    await button(page, "Back to the list").click();
  }
  const answers: string[] = [];
  page.on("dialog", (question) => (answers.push(question.message()), void question.accept()));
  await button(page, "Duplicate Oat and raisin").click();
  await expect(box(page, "Name (English)")).toHaveValue("Oat and raisin (copy)");
  await button(page, "Back to the list").click();
  await button(page, "Delete Oat and raisin").click();
  expect(answers.at(-1)).toContain("• The collection “All cookies”");
  await button(page, "Close").click();
  await button(page, "Changes (2)").click();
  await button(page, "Discard Chocolate chip").click();
  await expect(dialog(page).getByText("Chocolate chip")).toHaveCount(0);
  await expect(dialog(page).getByText("Ginger snap")).toBeVisible();
  await button(page, "Close").click();
  await saveNow(page);
  const { products } = await saved("products.json");
  expect(products.map(({ slug }: { slug: string }) => slug)).toEqual(["chocolate-chip", "ginger-snap", "oat-and-raisin-2"]);
  expect(products.map(({ summary }: { summary: { en: string } }) => summary.en)).toEqual(["Brown butter dough with dark chocolate.", "New words", "Chewy rolled oats and plump raisins."]);
  expect(products[2]).toMatchObject({ status: "draft", publishedAt: null });
});

test("a collection is made, filled, ordered and saved", async ({ page }) => {
  await openEditor(page);
  await openShop(page, "Collections");
  await box(page, "Name of a new collection").fill("Gifts");
  await dialog(page).getByRole("button", { name: "Add", exact: true }).click();
  for (const name of ["Ginger snap", "Chocolate chip"]) await dialog(page).getByLabel("Add a product").selectOption({ label: name });
  await button(page, "Move Chocolate chip up").click();
  await box(page, "Address").fill("cookies");
  await expect(dialog(page).getByText("Another one has this address.")).toBeVisible();
  await box(page, "Address").fill("gift-ideas");
  await button(page, "Close").click();
  await saveNow(page);
  expect((await saved("collections.json")).collections[1]).toMatchObject({ slug: "gift-ideas", title: { en: "Gifts" }, productIds: ["chocolate-chip", "ginger-snap"] });
});
