import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { button, inPreview, openEditor, resetStore, saved, saveNow, settings, STORE, writeStore } from "./helpers/browser";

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
const photo = (alt?: string) => ({ src: "/images/cookies.svg", alt: alt ? { en: alt, fr: alt } : {}, decorative: !alt, width: 800, height: 600 });
const both = (text: string) => ({ en: text, fr: text });
const rich = (text: string) => both(text ? `<p>${text}</p>` : "");

/** Every module of this task, with all its blocks, in one scheme. `say` turns a short text into what is tested. */
function everything(scheme: string, say: (text: string) => string): Json[] {
  const heading = (id: string) => item("Heading", `h-${id}`, { text: both(say("A heading about cookies")), level: "h2", textSize: { desktop: 32, tablet: "auto", mobile: "auto" } });
  const text = (id: string) => item("Text", `t-${id}`, { text: rich(say("A few words about butter and sugar.")) });
  const link = (id: string) => item("Button", `b-${id}`, { label: both(say("Shop now") || "Go"), link: { kind: "page", pageId: "terms" }, look: "filled" });
  const band = (type: string, id: string, props: Json) => item(type, `${scheme}-${id}`, { style: { scheme }, ...props });
  const own = (name: string) => `${scheme}-${name}`;
  const words = (name: string) => [heading(own(name)), text(own(name)), link(own(name))];
  return [
    band("Hero", "hero", { blocks: words("hero"), image: photo(), imageMobile: photo(), imagePlace: "background", darken: 60, position: "bottom-right", height: "medium" }),
    band("Hero", "beside", { blocks: words("beside"), image: photo(), position: "top-right", height: "small" }),
    band("ImageWithText", "iwt", { blocks: words("iwt"), image: photo("Cookies"), side: "right", imageWidth: "two-thirds", shape: "square", mobileFirst: "text" }),
    band("RichText", "rich", { blocks: [...words("rich"), item("Divider", own("line"), { thickness: 2 }), item("ShippingRates", own("rates"))] }),
    band("Multicolumn", "columns", { columns: 4, columnsMobile: 2, column1: [item("Icon", own("i1"), { icon: "truck" }), ...words("c1")], column2: [item("Image", own("p1"), { image: photo("Tray"), shape: "circle" })], column3: [text(own("c3"))], column4: [heading(own("c4"))] }),
    band("Faq", "faq", { title: both(say("Questions")), openFirst: "yes", oneOpen: "yes", questions: ["one", "two", "three"].map((name) => item("Question", own(`q-${name}`), { question: both(say(`Question ${name}`) || "?"), answer: rich(say(`Answer ${name}`)) })) }),
    band("Testimonials", "quotes", { title: both(say("Quotes")), columns: 3, cards: [1, 2].map((number) => item("Testimonial", own(`card-${number}`), { quote: both(say("So good")), name: both(say("Example")), detail: both(say("Town")), photo: number === 1 ? photo() : null, stars: number === 1 ? 4 : 0 })) }),
    band("CustomSection", "custom", { direction: "row", gap: "large", blocks: [item("Icon", own("i2"), { icon: "gone", name: both("Named") }), ...words("custom"), item("Spacer", own("space"), { height: "large", heightMobile: "medium" }), item("Image", own("p2"), { image: photo(), link: { kind: "page", pageId: "terms" } }), item("Divider", own("line2"))] }),
  ];
}

const axe = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  return violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html.slice(0, 160))]);
};
/** Items that reach outside the page or outside the module that holds them. */
const spilling = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll("main [data-item], main h2, main summary, main blockquote")]
      .filter((element) => element.checkVisibility() && (element.getBoundingClientRect().right > innerWidth + 1 || element.getBoundingClientRect().left < -1 || element.scrollWidth > element.clientWidth + 1))
      .map((element) => element.getAttribute("data-item") ?? element.textContent),
  );

const TEXTS: Record<string, (text: string) => string> = {
  normal: (text) => text,
  empty: () => "",
  long: (text) => `${text} ${text} ${text} anticonstitutionnellement-anticonstitutionnellement`,
};

for (const [name, say] of Object.entries(TEXTS)) {
  test(`every content module fits every width, language and scheme with ${name} text`, async ({ page }) => {
    test.setTimeout(120_000);
    for (const scheme of ["plain", "tint", "dark"]) {
      await editFile("pages/terms.json", (file) => (file.modules = everything(scheme, say)));
      for (const locale of name === "normal" ? ["en", "fr"] : ["fr"]) {
        for (const width of [360, 768, 1280]) {
          const where = `${name} ${scheme} ${locale} ${width}`;
          await page.setViewportSize({ width, height: 900 });
          await page.goto(`/${locale}/terms`);
          await expect(page.locator(`[data-item="${scheme}-custom"]`), where).toBeVisible();
          expect(await page.evaluate(() => document.documentElement.scrollWidth), where).toBe(width);
          expect(await spilling(page), where).toEqual([]);
          if (width !== 768) expect(await axe(page), where).toEqual([]);
          if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/modules-${name}-${scheme}-${locale}-${width}.png`, fullPage: true });
        }
      }
    }
  });
}

test("only the first photo of a page loads at once", async ({ page }) => {
  await editFile("pages/terms.json", (file) => (file.modules = [item("RichText", "words", { blocks: [] }), ...everything("plain", TEXTS.normal!).slice(2)]));
  for (const [address, count] of [["/en/terms", 4], ["/en", 1], ["/en/products/chocolate-chip", 1], ["/en/collections/cookies", 3]] as const) {
    await page.goto(address);
    const loading = await page.locator("main img").evaluateAll((all) => all.map((img) => (img as HTMLImageElement).loading));
    expect(loading.length, address).toBeGreaterThanOrEqual(count);
    expect(loading[0], address).toBe("eager");
    expect(loading.slice(1).filter((way) => way !== "lazy"), address).toEqual([]);
  }
});

test("a phone gets the hero's other photo, and the darkening follows its setting", async ({ page }) => {
  await editFile("pages/terms.json", (file) => {
    file.modules = everything("plain", TEXTS.normal!).slice(0, 1);
    file.modules[0].props.imageMobile = { ...photo(), src: "/images/ginger-snap.svg" };
  });
  const src = () => page.locator('[data-item="plain-hero"] img').evaluate((img) => (img as HTMLImageElement).currentSrc);
  await page.goto("/en/terms");
  await expect.poll(src).toContain("cookies.svg");
  await expect(page.locator('[data-item="plain-hero"]')).toHaveAttribute("data-scheme", "dark");
  expect(await page.locator('[data-item="plain-hero"]').evaluate((hero) => getComputedStyle(hero, "::before").opacity)).toBe("0.6");
  await page.setViewportSize({ width: 360, height: 740 });
  await page.reload();
  await expect.poll(src).toContain("ginger-snap.svg");
});

test("questions open with the keyboard, one at a time, and two lists do not touch each other", async ({ page, browser }) => {
  await editFile("pages/terms.json", (file) => (file.modules = [...everything("plain", TEXTS.normal!), ...everything("tint", TEXTS.normal!)].filter(({ type }) => type === "Faq")));
  await page.goto("/en/terms");
  const row = (id: string) => page.locator(`[data-item="${id}"]`);
  await expect(row("plain-q-one")).toHaveAttribute("open");
  await expect(row("tint-q-one")).toHaveAttribute("open");
  await expect(row("plain-q-two")).not.toHaveAttribute("open");
  await row("plain-q-two").locator("summary").press("Enter");
  await expect(row("plain-q-two").getByText("Answer two")).toBeVisible();
  await expect(row("plain-q-one")).not.toHaveAttribute("open");
  await expect(row("tint-q-one")).toHaveAttribute("open");
  // Search engines and Ctrl+F find the closed ones, with or without JavaScript.
  const plain = await browser.newContext({ javaScriptEnabled: false });
  const still = await plain.newPage();
  await still.goto("/en/terms");
  await expect(still.locator('[data-item="plain-q-three"]')).toContainText("Answer three");
  await plain.close();
});

test("shipping rates come from the store settings, for the visitor's country", async ({ page }) => {
  await editFile("site.json", ({ shipping }) => Object.assign(shipping, { CAD: { flat: 1234, freeFrom: 10000 }, USD: { flat: 0, freeFrom: null } }));
  await editFile("pages/terms.json", (file) => (file.modules = [item("RichText", "rich", { blocks: [item("ShippingRates", "rates")] })]));
  await page.goto("/en/terms");
  await expect(page.locator("header select[data-ready]")).toHaveCount(1);
  const rates = page.locator('[data-item="rates"]');
  await expect(rates.getByText("Shipping: $12.34")).toBeVisible();
  await expect(rates.getByText("Free shipping on orders of $100.00 or more")).toBeVisible();
  await page.locator("header select[data-ready]").selectOption("US");
  await expect(rates.getByText("Shipping is free")).toBeVisible();
  await expect(rates.getByText("Shipping: $12.34")).toBeHidden();
  await page.goto("/fr/terms");
  await expect(rates).toContainText("Livraison : 12,34\u00a0$");
});

test("each new module looks finished when added, and saves", async ({ page }) => {
  await openEditor(page);
  await button(page, "Add").first().click();
  const names = ["Hero", "Image with text", "Rich text", "Multicolumn", "Questions and answers", "Testimonials", "Custom section"];
  for (const name of names) await button(page, `Add ${name}`).click();
  // A block's settings that the file leaves out show what the item shows.
  const frame = page.frameLocator("#preview-frame");
  await expect(frame.locator('[data-block="testimonial"]').first()).toContainText("Replace with a real customer quote");
  await expect(frame.locator('[data-block="question"]').nth(2).locator('[data-part="answer"]')).toBeVisible();
  await frame.locator('[data-module="custom-section"] [data-block="icon"]').click();
  await settings(page).getByRole("radio", { name: "Cookie", exact: true }).check();
  await saveNow(page);
  const { modules } = await saved("pages/home.json");
  const added = modules.slice(2);
  expect(added.map(({ type }: Json) => type)).toEqual(["Hero", "ImageWithText", "RichText", "Multicolumn", "Faq", "Testimonials", "CustomSection"]);
  expect(added[6].props.blocks[0].props.icon).toBe("cookie");
  const ids = JSON.stringify(modules).match(/"id":"[^"]+"/g)!;
  expect(new Set(ids).size).toBe(ids.length);
  for (const width of [360, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/en");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    expect(await spilling(page)).toEqual([]);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/added-${width}.png`, fullPage: true });
  }
  await expect(page.locator("main h1")).toHaveCount(1);
  expect(await axe(page)).toEqual([]);

  await openEditor(page);
  await inPreview(page, added[0].props.id).click({ position: { x: 3, y: 3 } });
  await page.getByRole("tab", { name: "Style" }).click();
  await expect(settings(page).getByLabel("Darken the photo")).toHaveValue("4");
  await expect(settings(page).getByText("The editor cannot measure a photo")).toBeVisible();
});
