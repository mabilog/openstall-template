import { mkdir, readdir, writeFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";
import type { Review } from "../builder/content/schemas";
import { button, inPreview, openEditor, resetStore, saved, saveNow, STORE } from "./helpers/browser";

test.beforeEach(resetStore);

const COOKIE = "/en/products/chocolate-chip";
const FOLDER = `${STORE}/.reviews/local`;
const TEXT = "Written for a test, long enough to send.";
const waiting = () => readdir(FOLDER).catch(() => []);
const section = (page: Page) => page.locator('[data-module="product-reviews"]');
const axe = async (page: Page, part = "body") => (await new AxeBuilder({ page }).include(part).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html.slice(0, 160))]);
const photo = async (name: string, background: string, width = 300) => ({ name, mimeType: "image/png", buffer: await sharp({ create: { width, height: 200, channels: 3, background } }).png().toBuffer() });

async function fill(page: Page, { name = "Tester", stars = 4, photos = [] as Awaited<ReturnType<typeof photo>>[] } = {}) {
  await page.goto(COOKIE);
  await button(page, "Write a review").click();
  await page.getByRole("radio", { name: `${stars} out of 5 stars` }).check();
  await page.getByLabel("Name to show").fill(name);
  await page.getByLabel("Your review").fill(TEXT);
  if (photos.length > 0) await page.getByLabel("Photos (optional)").setInputFiles(photos);
  await expect(section(page).getByRole("img", { name: /^Your photo/ })).toHaveCount(photos.length);
}
const send = async (page: Page) => {
  await button(page, "Send review").click();
  await expect(section(page).getByText("Thank you. Your review will appear after the store checks it.")).toBeFocused();
};
async function openWaiting(page: Page) {
  await openEditor(page, "/editor?page=template:product");
  await page.getByText("Shop (1)", { exact: true }).click();
  await button(page, "Reviews (1)").click();
  return page.getByRole("dialog");
}

test("a review with three photos goes from the form, through the owner, to the product page", async ({ page }) => {
  const photos = [await photo("one.png", "#c33", 3000), await photo("two.png", "#3c3"), await photo("three.png", "#33c")];
  await fill(page, { photos });
  await send(page);
  expect(await waiting()).toHaveLength(1);
  await page.goto(COOKIE);
  await expect(page.getByText(TEXT)).toHaveCount(0);

  const dialog = await openWaiting(page);
  await expect(dialog.getByText(TEXT)).toBeVisible();
  await expect(dialog.getByText("4 out of 5 stars")).toBeVisible();
  await expect(dialog.getByRole("img")).toHaveCount(3);
  expect(await axe(page, "dialog[open]")).toEqual([]);
  await button(page, "Approve the review by Tester").click();
  await expect(dialog.getByRole("status")).toHaveText("Approved, not published yet");
  await expect(button(page, "Approve the review by Tester")).toHaveCount(0);
  await button(page, "Close").click();
  await expect(inPreview(page, "ProductReviews-start").getByText(TEXT)).toBeVisible();
  await saveNow(page);
  const [review] = (await saved("reviews.json")).reviews as Review[];
  expect(review).toMatchObject({ name: "Tester", rating: 4, text: TEXT, language: "en", productId: "chocolate-chip" });
  expect(review!.photos.map(({ width }) => width)).toEqual([1600, 300, 300]);
  expect(review!.photos[1]!.alt).toEqual({ en: "Photo 2 from Tester’s review", fr: "Photo 2 de l’avis de Tester" });

  await page.goto(COOKIE);
  await expect(section(page).getByText(TEXT)).toBeVisible();
  await expect(section(page).getByRole("button", { name: /^Photo/ })).toHaveCount(3);
  // On this computer, saved is as far as it goes, so the next look at the list clears it.
  await openEditor(page);
  await expect.poll(waiting).toEqual([]);
});

test("an owner leaves out a photo, and a draft that is discarded leaves the review waiting", async ({ page }) => {
  await fill(page, { photos: [await photo("one.png", "#c33"), await photo("two.png", "#3c3")] });
  await send(page);
  page.on("dialog", (question) => void question.accept());
  let dialog = await openWaiting(page);
  await dialog.getByRole("checkbox").first().uncheck();
  await button(page, "Approve the review by Tester").click();
  await button(page, "Close").click();
  await expect(inPreview(page, "ProductReviews-start").getByRole("button", { name: /^Photo/ })).toHaveCount(1);
  await button(page, "Changes (1)").click();
  await page.getByRole("dialog").getByRole("button", { name: /Discard/ }).last().click();
  await expect(page.getByText("Shop (1)", { exact: true })).toBeAttached();
  expect(await waiting()).toHaveLength(1);
  dialog = await openWaiting(page);
  await expect(button(page, "Approve the review by Tester")).toBeVisible();
});

test("a rejected review is gone at once and never reached the content", async ({ page }) => {
  await fill(page, { stars: 1 });
  await send(page);
  const dialog = await openWaiting(page);
  const asked: string[] = [];
  page.once("dialog", (question) => (asked.push(question.message()), void question.dismiss()));
  await button(page, "Reject the review by Tester").click();
  expect(asked[0]).toContain("A low number of stars is not a fair reason.");
  expect(await waiting()).toHaveLength(1);
  page.once("dialog", (question) => void question.accept());
  await button(page, "Reject the review by Tester").click();
  await expect(dialog.getByText("No reviews are waiting.")).toBeVisible();
  expect(await waiting()).toEqual([]);
  expect(await readdir(`${STORE}/content`)).not.toContain("reviews.json");
});

test("the form works by keyboard, and says what is missing in both languages", async ({ page }) => {
  for (const [address, write, submit, missing] of [
    ["/fr/products/chocolate-chip", "Écrire un avis", "Envoyer l’avis", ["Choisissez un nombre d’étoiles.", "Entrez un nom à afficher avec votre avis.", "Écrivez au moins 10 caractères."]],
    [COOKIE, "Write a review", "Send review", ["Choose a number of stars.", "Enter a name to show with your review.", "Write at least 10 characters."]],
  ] as const) {
    await page.setViewportSize({ width: 320, height: 900 });
    await page.goto(address);
    await expect(section(page).getByRole("radio")).toHaveCount(0);
    await button(page, write).press("Enter");
    await expect(section(page).getByRole("radio", { checked: true })).toHaveCount(0);
    await button(page, submit).press("Enter");
    for (const line of missing) await expect(section(page).getByText(line)).toBeVisible();
    await expect(section(page).getByRole("radiogroup")).toHaveAccessibleDescription(missing[0]);
    await expect(section(page).getByRole("radio").first()).toBeFocused();
    expect(await axe(page)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  }
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("radio", { name: "2 out of 5 stars" })).toBeChecked();
  await page.keyboard.press("Tab");
  await page.keyboard.type("Tester");
  await page.keyboard.press("Tab");
  await page.keyboard.type("Short");
  await button(page, "Send review").press("Enter");
  await expect(page.getByLabel("Your review")).toBeFocused();
  await expect(page.getByLabel("Your review")).toHaveAccessibleDescription(/Write at least 10 characters\..*5 of 2000 characters/);
  await page.keyboard.type(" but now long enough");
  // Photos, the button for them, and Send. The hidden box is never on the way.
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("Photos (optional)")).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(section(page).getByText("Thank you.")).toBeFocused();
  expect(await waiting()).toHaveLength(1);
});

test("photos: at most three, wrong ones are named, and one can be removed", async ({ page }) => {
  await fill(page, { photos: [await photo("one.png", "#c33"), await photo("two.png", "#3c3")] });
  const input = page.getByLabel("Photos (optional)");
  await input.setInputFiles([{ name: "letter.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF") }]);
  await expect(section(page).getByText("letter.pdf could not be used. Photos can be JPEG, PNG or WebP.")).toBeVisible();
  await input.setInputFiles([await photo("three.png", "#33c"), await photo("four.png", "#333")]);
  await expect(section(page).getByText("You can add at most 3 photos.")).toBeVisible();
  await expect(section(page).getByRole("img", { name: /^Your photo/ })).toHaveCount(3);
  await button(page, "Remove photo 2").click();
  await expect(section(page).getByRole("img", { name: /^Your photo/ })).toHaveCount(2);
  await expect(input).toBeFocused();
  // A photo of noise is the hardest to shrink.
  const noise = await sharp({ create: { width: 2400, height: 2400, channels: 3, background: "#888", noise: { type: "gaussian", mean: 128, sigma: 60 } } }).png({ compressionLevel: 1 }).toBuffer();
  await input.setInputFiles([{ name: "noise.png", mimeType: "image/png", buffer: noise }]);
  await expect(section(page).getByRole("img", { name: /^Your photo/ })).toHaveCount(3);
  // The route refuses one over 1 MB, so arriving proves that it was shrunk.
  await send(page);
});

test("after a failed send everything is still in the form, and a full list and a closed one say so", async ({ page }) => {
  await fill(page, { photos: [await photo("one.png", "#c33")] });
  await mkdir(FOLDER, { recursive: true });
  await Promise.all(Array.from({ length: 200 }, (_, index) => writeFile(`${FOLDER}/1798124400000-${index.toString(16).padStart(16, "0")}.zip`, "")));
  await button(page, "Send review").click();
  await expect(section(page).getByText(/^Too many reviews are waiting/)).toBeVisible();
  await page.route("**/api/reviews", (route) => route.fulfill({ status: 503, json: { error: { code: "reviews-closed", message: "" } } }));
  await button(page, "Send review").click();
  await expect(section(page).getByText(/^Reviews are closed for now/)).toBeVisible();
  await page.unroute("**/api/reviews");
  await page.route("**/api/reviews", (route) => route.abort());
  await button(page, "Send review").click();
  await expect(section(page).getByText(/^Your review was not sent/)).toBeVisible();
  await expect(page.getByLabel("Name to show")).toHaveValue("Tester");
  await expect(page.getByLabel("Your review")).toHaveValue(TEXT);
  await expect(section(page).getByRole("img", { name: "Your photo 1" })).toBeVisible();
  await expect(page.getByRole("radio", { name: "4 out of 5 stars" })).toBeChecked();
  await page.unroute("**/api/reviews");
  await resetStore();
  await send(page);
});

test("the editor's preview shows the form and sends nothing", async ({ page }) => {
  let sent = 0;
  await page.route("**/api/reviews", (route) => (sent++, route.abort()));
  await page.goto("/editor/preview?page=template:product&lang=en");
  await button(page, "Write a review").click();
  await page.getByRole("radio", { name: "5 out of 5 stars" }).check();
  await page.getByLabel("Name to show").fill("Owner");
  await page.getByLabel("Your review").fill(TEXT);
  await button(page, "Send review").click();
  await expect(page.getByText("This is a preview, so nothing was sent.")).toBeVisible();
  expect(sent).toBe(0);
  expect(await waiting()).toEqual([]);
});

test("without JavaScript there is no button that does nothing", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  await page.goto(COOKIE);
  await expect(section(page).getByText("No reviews yet.")).toBeVisible();
  await expect(button(page, "Write a review")).toBeHidden();
  await context.close();
});
