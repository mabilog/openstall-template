import { readdir, readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { zipSync } from "fflate";
import sharp from "sharp";
import { defaultText } from "../builder/store/default-text";
import { FONT_FILES } from "../builder/store/fonts";
import { PHOTO, review, reviewsFile } from "./helpers/reviews";
import { button, inPreview, openEditor, openList, resetStore, saveNow, STORE, writeStore } from "./helpers/browser";

test.beforeEach(resetStore);

const speak = (page: Page, language: string) => page.addInitScript((code) => localStorage.setItem("openstall:language", code), language);

/** Every text of the owner's own store, which the editor shows as it is. */
async function storeTexts(): Promise<string[]> {
  const found = new Set<string>();
  const collect = (value: unknown): void => {
    if (typeof value === "string") found.add(value.replace(/<[^>]*>/g, " ").trim());
    else if (value && typeof value === "object") Object.entries(value).forEach(([key, inner]) => (found.add(key), collect(inner)));
  };
  for (const file of await readdir(`${STORE}/content`, { recursive: true })) {
    if (file.endsWith(".json")) collect(JSON.parse(await readFile(`${STORE}/content/${file}`, "utf8")));
  }
  collect(defaultText);
  return [...found].filter(Boolean).sort((a, b) => b.length - a.length);
}

/** Texts and labels on screen that hold words from neither the editor's text files nor the store. */
async function unmarked(page: Page, known: string[]): Promise<string[]> {
  const texts = await page.evaluate(() => {
    const seen = new Set<string>();
    const open = document.querySelector("dialog[open]") ?? document.body;
    // Hidden on screen, and read out by a screen reader.
    document.querySelectorAll('[id^="dnd-kit-description"]').forEach(({ textContent }) => seen.add(textContent!));
    for (const element of open.querySelectorAll<HTMLElement>("*")) {
      if (!element.checkVisibility()) continue;
      if (element.closest("script, style, textarea, nextjs-portal, [lang=en], [contenteditable]")) continue;
      for (const name of ["aria-label", "title", "placeholder", "alt", "aria-roledescription"]) seen.add(element.getAttribute(name) ?? "");
      const style = getComputedStyle(element);
      // Puck names the page's three areas by their keys. The editor hides those and shows words instead.
      if (style.fontSize !== "0px") for (const node of element.childNodes) if (node.nodeType === Node.TEXT_NODE) seen.add(node.textContent!);
      for (const part of ["::before", "::after"]) {
        const { content } = getComputedStyle(element, part);
        if (content.startsWith('"')) seen.add(content.slice(1, -1));
      }
    }
    return [...seen];
  });
  return texts.filter((text) => {
    let rest = text;
    for (let before = ""; before !== rest; ) {
      before = rest;
      rest = rest.replace(/⟦[^⟦⟧]*⟧/g, " ");
    }
    for (const own of known) if (rest.trim() === own || rest.trim() === `/${own}`) return false;
    return /\p{L}/u.test(rest);
  });
}

const NAMES = ["Sam Owner", "Alex Editor"];
/** Not words of the editor: names of fonts, languages in their own language, file names and CSS selectors. */
const ALLOWED = [/^\[data-/, /^⟦?zz⟧?$/, /^(English|Français)$/, /^\/?images\//, /\.(svg|webp|png|jpg|json)$/, /^#[0-9a-f]+$/i, /^https:\/\/$/, /^(CAD|USD) [$\d.,–\s]+$/];

test("no screen has words that are missing from the text files", async ({ page }) => {
  test.setTimeout(120_000);
  await writeStore(`${STORE}/content/reviews.json`, reviewsFile([review("r1", "chocolate-chip", 4, { photos: [PHOTO] })]));
  const layoutPath = `${STORE}/content/layout.json`;
  const layout = JSON.parse(await readFile(layoutPath, "utf8"));
  const visibility = { desktop: true, tablet: true, mobile: true };
  layout.before.unshift({ type: "AnnouncementBar", props: { id: "AnnouncementBar-start", visibility, blocks: [] } });
  layout.after[0].props.blocks.push({ type: "SocialLinks", props: { id: "SocialLinks-start", visibility, x: { kind: "url", url: "https://x.com/cookies" } } });
  await writeStore(layoutPath, JSON.stringify(layout));
  const homePath = `${STORE}/content/pages/home.json`;
  const home = JSON.parse(await readFile(homePath, "utf8"));
  const start = (type: string, props = {}) => ({ type, props: { id: `${type}-start`, visibility, ...props } });
  // One of each everyday module and block.
  home.modules.push(
    start("ImageWithText", { blocks: [], image: null }),
    start("CustomSection", { blocks: ["Image", "Icon", "Divider", "Spacer", "ShippingRates"].map((type) => start(type)) }),
    start("RichText", { blocks: [] }),
    start("Slideshow", { slides: [start("Slide")] }),
    start("Gallery", { images: [] }),
    start("FeaturedProducts", { products: { from: "chosen", productIds: ["ginger-snap", "gone"] } }),
    start("CollectionList", { cards: [start("CollectionCard")] }),
    start("VideoSection", { video: [start("Video", { video: { service: "youtube", id: "dQw4w9WgXcQ", start: 0 } })] }),
    start("Faq", { questions: [start("Question")] }),
    start("Testimonials", { cards: [start("Testimonial")] }),
  );
  await writeStore(homePath, JSON.stringify(home));
  const known = [...(await storeTexts()), ...NAMES];
  const fonts = Object.values(FONT_FILES).map(({ name }) => name as string);
  const found: string[] = [];
  const look = async (screen: string) => {
    for (const text of await unmarked(page, known)) {
      if (!ALLOWED.some((pattern) => pattern.test(text)) && !fonts.includes(text)) found.push(`${screen}: ${text}`);
    }
  };
  await speak(page, "zz");

  // The live site, as its owner sees it, with answers that only a hosted site gives.
  const old = "a".repeat(40);
  const history = [1, 2, 3].map((day) => ({ revision: String(day).repeat(40), date: `2026-01-0${day}T10:00:00Z`, author: NAMES[1], message: "", published: day === 2 }));
  await page.route("**/api/editor/content*", async (route) => {
    const answer = await (await route.fetch()).json();
    if (route.request().url().includes(old)) delete answer.files["content/pages/terms.json"];
    await route.fulfill({ json: { ...answer, site: "live", user: { name: NAMES[0], role: "developer" } } });
  });
  await page.route("**/api/editor/status", (route) => route.fulfill({ json: { saved: { revision: old, build: "done" }, live: { revision: old, changed: ["content/pages/terms.json"], build: "done", running: true, publishedAt: history[0]!.date } } }));
  await page.route("**/api/editor/versions*", (route) => route.fulfill({ json: { versions: history } }));
  await page.route("**/api/editor/publish", (route) => route.fulfill({ json: { saved: "b".repeat(40), live: old, changed: [{ path: "content/pages/terms.json", author: NAMES[1] }], history } }));

  await openEditor(page);
  await expect(page).toHaveTitle("⟦Editor⟧");
  await expect(page.locator("html")).toHaveAttribute("lang", "zz");
  await openList(page);
  await look("page settings");

  const tabs = ["⟦Content⟧", "⟦Style⟧", "⟦Visibility⟧", "⟦Locks⟧"];
  for (const [id, own] of [["Hero-home", tabs], ["Multicolumn-flavours", tabs], ["ImageWithText-start", tabs], ["CustomSection-start", tabs], ["Image-start", tabs.slice(0, 3)], ["Icon-start", tabs.slice(0, 3)], ["Divider-start", tabs.slice(1, 3)], ["Spacer-start", tabs.slice(1, 3)], ["ShippingRates-start", tabs.slice(1, 3)], ["RichText-start", tabs], ["Slideshow-start", tabs], ["Slide-start", tabs.slice(0, 3)], ["Gallery-start", tabs], ["FeaturedProducts-start", tabs], ["CollectionList-start", tabs], ["CollectionCard-start", tabs.slice(0, 3)], ["VideoSection-start", tabs], ["Video-start", tabs.slice(0, 3)], ["Faq-start", tabs], ["Question-start", tabs.slice(0, 3)], ["Testimonials-start", tabs], ["Testimonial-start", tabs.slice(0, 3)], ["AnnouncementBar-start", tabs], ["Header-store", tabs], ["Logo-header", tabs.slice(1, 3)], ["Menu-header", tabs.slice(0, 3)], ["LanguageSwitcher-header", tabs.slice(0, 3)], ["CartLink-header", tabs.slice(0, 3)], ["Footer-store", tabs], ["SocialLinks-start", tabs.slice(0, 3)], ["Heading-hero", tabs.slice(0, 3)], ["Text-c1", tabs.slice(0, 3)], ["Button-hero", tabs.slice(0, 3)]] as const) {
    // A slideshow is covered by its slides, but for the bar under them.
    await (id === "Slideshow-start" ? inPreview(page, id).locator('[data-part="controls"]') : inPreview(page, id)).click({ position: { x: 3, y: 3 } });
    for (const tab of own) {
      await page.getByRole("tab", { name: tab }).click();
      await look(`${id} ${tab}`);
    }
  }
  // Marks in the list, the message of an action, and an error in CSS that Save reports.
  await inPreview(page, "Hero-home").click({ position: { x: 3, y: 3 } });
  await page.getByRole("tab", { name: "⟦Visibility⟧" }).click();
  await page.getByLabel("⟦Show on mobile⟧").uncheck();
  await button(page, "⟦Copy⟧").click();
  await page.getByRole("tab", { name: "⟦Style⟧" }).click();
  await page.getByRole("textbox", { name: "⟦Custom CSS⟧" }).fill("body { color: red");
  await button(page, "⟦Save⟧").click();
  await expect(page.getByRole("alert").filter({ hasText: "nothing was saved" })).toBeVisible();
  await look("messages");
  await page.getByRole("textbox", { name: "⟦Custom CSS⟧" }).fill("");
  await button(page, "⟦Add⟧").first().click();
  await look("add panel");

  const itemId = (id: string) => (id === "Search" ? "Search-header" : `${id}-start`);
  // The templates, with every module and block that only they have.
  for (const [label, ids] of [["⟦Product page⟧", ["ProductDetails", "ProductImages", "ProductTitle", "ProductRating", "ProductPrice", "OptionPicker", "Quantity", "AddToCart", "ProductDescription", "ExtraDetails", "ProductSku", "ProductReviews", "RelatedProducts"]], ["⟦Collection page⟧", ["CollectionGrid"]], ["⟦Page not found⟧", ["NotFoundMessage"]], ["⟦Cart page⟧", ["Cart"]], ["⟦Search page⟧", ["SearchResults", "Search"]]] as const) {
    await page.getByLabel("⟦Page⟧", { exact: true }).selectOption({ label });
    await expect(inPreview(page, itemId(ids[0]))).toBeVisible();
    await look(label);
    for (const id of ids) {
      await inPreview(page, itemId(id)).click({ position: { x: 3, y: 3 } });
      for (const tab of ["⟦Content⟧", "⟦Style⟧"]) {
        const own = page.getByRole("tab", { name: tab });
        if (await own.count()) await own.click();
        await look(`${id} ${tab}`);
      }
    }
  }
  await page.getByLabel("⟦Page⟧", { exact: true }).selectOption("home");

  const screens = ["⟦Pages⟧", "⟦Photos in this store⟧", "⟦Theme⟧", "⟦Languages⟧", "⟦Store text⟧", "⟦Versions⟧", "⟦Changes (1)⟧", "⟦Publish⟧"];
  for (const name of screens) {
    await page.getByRole("banner").getByRole("button", { name, exact: true }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    if (name === "⟦Versions⟧") await dialog.getByRole("button", { name: NAMES[1] }).first().click();
    if (name === "⟦Publish⟧") await dialog.getByRole("button", { name: "⟦Compare⟧" }).first().click();
    if (name === "⟦Theme⟧") await dialog.getByRole("textbox", { name: "⟦Custom CSS⟧" }).fill("a {");
    await page.waitForTimeout(600);
    await look(name);
    await dialog.getByRole("button", { name: "⟦Close⟧" }).click();
  }
  for (const [screen, item] of [["⟦Products⟧", "Ginger snap"], ["⟦Collections⟧", "All cookies"]] as const) {
    await page.getByText("⟦Shop⟧", { exact: true }).click();
    await look("shop menu");
    await button(page, screen).click();
    await look(screen);
    await button(page, `⟦Edit ${item}⟧`).click();
    if (screen === "⟦Products⟧") await page.getByRole("textbox", { name: /Price in USD/ }).first().fill("x");
    await look(`${screen} form`);
    await button(page, "⟦Close⟧").click();
  }
  await page.getByText("⟦Shop⟧", { exact: true }).click();
  await button(page, "⟦Before launch⟧").click();
  await look("before launch");
  await button(page, "⟦Close⟧").click();
  for (const screen of ["⟦Menus⟧", "⟦Store settings⟧"]) {
    await page.getByText("⟦Shop⟧", { exact: true }).click();
    await button(page, screen).click();
    const dialog = page.getByRole("dialog");
    if (screen === "⟦Menus⟧") await button(page, "⟦Put Shipping into the dropdown of the link above⟧").click();
    else {
      await dialog.getByRole("textbox", { name: "⟦Contact email⟧" }).fill("x");
      await dialog.getByRole("textbox", { name: "⟦Old address, such as old-page⟧" }).fill("old");
      await button(page, "⟦Add an old address⟧").click();
      await dialog.getByRole("textbox", { name: "⟦Old address, such as old-page⟧" }).fill("cart");
    }
    await dialog.getByRole("button", { name: "⟦Choose where it leads⟧" }).first().click();
    await dialog.getByRole("textbox", { name: "⟦Or type an address⟧" }).fill("javascript:");
    await look(screen);
    await button(page, "⟦Close⟧").click();
  }
  // A store with a module, a link, a drawing and a page that are new here, and then a file that is refused.
  const files = Object.fromEntries(
    await Promise.all((await readdir(`${STORE}/content`, { recursive: true })).filter((name) => /\.(json|css)$/.test(name)).map(async (name) => [`content/${name}`, new Uint8Array(await readFile(`${STORE}/content/${name}`))] as const)),
  );
  const bytes = (value: unknown) => new Uint8Array(Buffer.from(typeof value === "string" ? value : JSON.stringify(value)));
  const button2 = start("Button", { label: { en: "Hello" }, look: "filled", link: { kind: "product", productId: "gone" } });
  const drawing = { src: "/images/star.svg", alt: {}, decorative: true, width: 40, height: 20 };
  const bundle = {
    ...files,
    "manifest.json": bytes({ format: "openstall", formatVersion: 1, builderVersion: "0.1.0", createdAt: "2026-12-25T10:00:00.000Z", kind: "store", itemTypes: [] }),
    "content/pages/home.json": bytes({ ...home, modules: [...home.modules, { type: "Hero", props: { ...start("Hero").props, blocks: [{ ...button2, props: { ...button2.props, id: "Button-new" } }], image: drawing } }, start("Countdown")] }),
    "content/reviews.json": bytes(reviewsFile([])),
    "public/images/star.svg": bytes('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 20"><rect width="40" height="20"/></svg>'),
  };
  await page.getByText("⟦Shop⟧", { exact: true }).click();
  await button(page, "⟦Export and import⟧").click();
  await page.getByLabel("⟦File to import⟧").setInputFiles({ name: "a.zip", mimeType: "application/zip", buffer: Buffer.from(zipSync(bundle)) });
  await expect(button(page, "⟦Put it in my draft⟧")).toBeVisible();
  await look("import");
  await page.getByLabel("⟦File to import⟧").setInputFiles({ name: "b.zip", mimeType: "application/zip", buffer: Buffer.from("no") });
  await expect(page.getByRole("dialog").getByRole("alert")).toBeVisible();
  await look("refused import");
  await button(page, "⟦Close⟧").click();
  // Last, because the number waiting becomes part of the menu's name.
  const written = review("w1", "chocolate-chip", 2, { name: NAMES[1] });
  const pixel = (await sharp({ create: { width: 9, height: 9, channels: 3, background: "#c96" } }).webp().toBuffer()).toString("base64");
  await page.route("**/api/editor/reviews", (route) => route.fulfill({ json: { isOpen: true, waiting: ["r1", "w1"].map((id) => ({ id, createdAt: "2026-12-24T10:00:00Z" })) } }));
  await page.route("**/api/editor/reviews/*", (route) => route.fulfill({ json: { review: { ...written, id: route.request().url().split("/").pop() }, photos: [pixel] } }));
  await page.getByText("⟦Shop⟧", { exact: true }).click();
  await button(page, "⟦Reviews⟧").click();
  await look("reviews");
  await button(page, "⟦Waiting (1)⟧").click();
  await expect(page.getByRole("checkbox", { name: "⟦Use this photo⟧" })).toBeVisible();
  await look("waiting reviews");
  await button(page, "⟦Close⟧").click();
  await page.getByText("⟦Shop (1)⟧", { exact: true }).click();
  await look("shop menu with a number");
  expect([...new Set(found)]).toEqual([]);
});

test("the editor speaks French while English text is edited, and remembers it", async ({ page }) => {
  await openEditor(page);
  await page.getByLabel("Editor language").selectOption({ label: "Français" });
  await expect(button(page, "Enregistrer")).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await expect(page.getByLabel("Langue de l’aperçu")).toHaveValue("en");
  // The size first: a click while the preview is still changing its size lands on another item.
  await page.setViewportSize({ width: 1280, height: 900 });
  await openEditor(page);
  await expect(button(page, "Enregistrer")).toBeVisible();

  // The left panel keeps its width, and nothing in it is cut off sideways.
  const cutOff = () =>
    page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>("section[aria-label='Réglages'], section[aria-label='Réglages'] *, section[aria-label='Structure de la page']")]
        .filter((element) => element.scrollWidth > element.clientWidth + 1 && element.clientWidth > 0 && !["TEXTAREA", "INPUT", "SELECT"].includes(element.tagName) && getComputedStyle(element).display !== "inline")
        .map((element) => `${element.tagName}.${element.className}: ${element.textContent!.slice(0, 40)}`),
    );
  for (const item of ["Hero-home", "Heading-hero"]) {
    await inPreview(page, item).click(item === "Hero-home" ? { position: { x: 3, y: 3 } } : {});
    // Only a module has locks.
    for (const tab of ["Contenu", "Style", "Visibilité", ...(item === "Hero-home" ? ["Verrous"] : [])]) {
      await page.getByRole("tab", { name: tab }).click();
      // Only a heading has text sizes. Their names must be there before they are measured.
      if (item === "Heading-hero" && tab === "Style") await expect(page.getByText("Ordinateur", { exact: true }).last()).toBeVisible();
      expect(await cutOff(), `${item} ${tab}`).toEqual([]);
    }
  }
});

test("a changed store text shows in its own language only, and can go back", async ({ page }) => {
  await openEditor(page);
  await button(page, "Store text").click();
  const dialog = page.getByRole("dialog", { name: "Store text" });
  await dialog.getByRole("searchbox").fill("pied de");
  const french = dialog.getByRole("textbox", { name: "Pied de page (French)" });
  await expect(dialog.getByRole("textbox")).toHaveCount(2);
  // Typed letter by letter, because the box must stay when its text no longer matches the search.
  await french.selectText();
  await page.keyboard.type("Bas de page");
  await expect(french).toHaveValue("Bas de page");
  await button(page, "Close").click();
  await saveNow(page);
  const menu = page.locator("footer nav");
  await page.goto("/fr");
  await expect(menu).toHaveAttribute("aria-label", "Bas de page");
  await page.goto("/en");
  await expect(menu).toHaveAttribute("aria-label", "Footer");

  await openEditor(page);
  await button(page, "Store text").click();
  await button(page, "Back to original: Pied de page (French)").click();
  await expect(french).toHaveValue("");
  await expect(french).toHaveAttribute("placeholder", "Pied de page");
  await button(page, "Close").click();
  await saveNow(page);
  await page.goto("/fr");
  await expect(menu).toHaveAttribute("aria-label", "Pied de page");
});
