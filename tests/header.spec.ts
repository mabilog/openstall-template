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
const page = (pageId: string) => ({ kind: "page", pageId });
/** A long name, and eight links with one dropdown. */
const fill = () =>
  editFile("site.json", (site) => {
    site.name = "Les Biscuits de la Grand-Mère Tremblay";
    const names = [["Home", "Accueil"], ["Shipping", "Livraison et ramassage"], ["Terms", "Conditions de vente"], ["Privacy", "Confidentialité"], ["Returns", "Retours et échanges"], ["Cookies", "Tous nos biscuits"], ["Ginger", "Gingembre"], ["Visit", "Nous rendre visite"]];
    const links = [page("home"), page("shipping"), page("terms"), page("privacy"), page("returns"), { kind: "collection", collectionId: "cookies" }, { kind: "product", productId: "ginger-snap" }, { kind: "url", url: "https://example.com/" }];
    site.menus[0].links = names.map(([en, fr], index) => ({ id: `l${index}`, label: { en, fr }, link: links[index], children: index === 1 ? [{ id: "child", label: { en: "Rules", fr: "Règlement" }, link: page("terms") }] : [] }));
  });
const axe = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  return violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html.slice(0, 160))]);
};
const opener = (page: Page) => page.locator("header").getByRole("button", { name: "Menu", exact: true });
const drawer = (page: Page) => page.getByRole("dialog", { name: "Menu", exact: true });

for (const place of ["left", "center"]) {
  test(`the header fits every width in both languages, logo ${place}`, async ({ page }) => {
    await fill();
    await editFile("layout.json", ({ before }) => (before[0].props.logoPlace = place));
    for (const locale of ["en", "fr"]) {
      for (const width of [360, 768, 1024, 1280]) {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(`/${locale}/shipping`);
        const where = `${locale} ${width}`;
        await expect(page.locator("header select[data-ready]"), where).toHaveCount(1);
        expect(await page.evaluate(() => document.documentElement.scrollWidth), where).toBe(width);
        await expect(page.locator('[data-item="Search-header"] a'), where).toBeInViewport({ ratio: 1 });
        await expect(page.locator('[data-item="CartLink-header"] a'), where).toBeInViewport({ ratio: 1 });
        const links = page.locator('[data-item="Menu-header"] > ul > li > a');
        await expect(links).toHaveCount(8);
        if (width < 1024) {
          await expect(links.first(), where).toBeHidden();
          await opener(page).click();
        }
        for (const link of await links.all()) await expect(link, where).toBeInViewport({ ratio: 1 });
        // Nothing lies on top of anything else.
        const overlaps = await page.evaluate(() => {
          const boxes = [...document.querySelectorAll("header a, header select")].filter((element) => element.checkVisibility() && (!document.querySelector(":popover-open") || element.closest(":popover-open"))).map((element) => ({ name: element.textContent, box: element.getBoundingClientRect() }));
          return boxes.flatMap((a, index) => boxes.slice(index + 1).filter((b) => a.box.left < b.box.right - 1 && b.box.left < a.box.right - 1 && a.box.top < b.box.bottom - 1 && b.box.top < a.box.bottom - 1).map((b) => `${a.name} / ${b.name}`));
        });
        expect(overlaps, where).toEqual([]);
        if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${place}-${locale}-${width}.png` });
        if (place === "left") expect(await axe(page), where).toEqual([]);
      }
    }
  });
}

test("the phone's menu keeps focus inside, closes with Escape and gives focus back", async ({ page }) => {
  await fill();
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/en/shipping");
  await expect(page.locator("header select[data-ready]")).toHaveCount(1);
  await opener(page).focus();
  await page.keyboard.press("Enter");
  const close = drawer(page).getByRole("button", { name: "Close menu" });
  await expect(close).toBeFocused();
  await expect(drawer(page).getByRole("navigation", { name: "Language" })).toBeVisible();
  await page.keyboard.press("Shift+Tab");
  await expect(drawer(page).getByRole("combobox", { name: "Country" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(close).toBeFocused();
  // All the way round, and never outside.
  for (let step = 0; step < 14; step++) {
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => Boolean(document.activeElement?.closest(":popover-open")))).toBe(true);
  }
  const more = drawer(page).locator("summary");
  await more.press("Enter");
  await expect(drawer(page).getByRole("link", { name: "Rules" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(drawer(page).getByRole("link", { name: "Rules" })).toBeHidden();
  await expect(more).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(drawer(page)).toBeHidden();
  await expect(opener(page)).toBeFocused();
  // A turned tablet shows the whole header again.
  await opener(page).click();
  await expect(drawer(page)).toBeVisible();
  await page.setViewportSize({ width: 1100, height: 740 });
  await expect(page.locator(":popover-open")).toHaveCount(0);
  await expect(page.locator("header").getByRole("link", { name: "Shipping" })).toBeVisible();
});

test("the menu opens without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 360, height: 740 } });
  const plain = await context.newPage();
  await plain.goto("/en");
  await opener(plain).click();
  await expect(plain.locator("header").getByRole("link", { name: "Shipping" })).toBeVisible();
  await context.close();
});

test("the first Tab skips to the content, and a dropdown works with the keyboard", async ({ page }) => {
  await fill();
  await page.goto("/en/terms");
  await expect(page.locator("header select[data-ready]")).toHaveCount(1);
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#main$/);
  await page.keyboard.press("Tab");
  expect(await page.evaluate(() => Boolean(document.activeElement?.closest("header")))).toBe(false);

  const more = page.locator("header summary");
  await more.press("Enter");
  const rules = page.locator("header").getByRole("link", { name: "Rules" });
  await expect(rules).toBeVisible();
  // The current page is marked, and so is the link whose dropdown holds it.
  await expect(rules).toHaveAttribute("aria-current", "page");
  await expect(page.locator("header").getByRole("link", { name: "Terms" })).toHaveAttribute("aria-current", "page");
  await expect(page.locator("header").getByRole("link", { name: "Shipping" })).toHaveAttribute("aria-current", "true");
  await expect(page.locator("header").getByRole("link", { name: "Home" })).not.toHaveAttribute("aria-current");
  await page.keyboard.press("Escape");
  await expect(rules).toBeHidden();
  await expect(more).toBeFocused();
  await more.press("Enter");
  await page.locator("header").getByRole("link", { name: "Privacy" }).focus();
  await expect(rules).toBeHidden();
});

test("a fixed header stays, or comes back when scrolling up, and never covers what has focus", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  const top = () => page.locator("header").evaluate((header) => Math.round(header.getBoundingClientRect().top));
  const go = async (fixed: string) => {
    await editFile("layout.json", ({ before }) => (before[0].props.fixed = fixed));
    await page.goto("/en");
    await expect(page.locator("header select[data-ready]")).toHaveCount(1);
    await page.evaluate(() => document.querySelector("main")!.insertAdjacentHTML("beforeend", '<div style="height:1500px"></div><p id="far"><a id="low" href="#far">Low</a></p><div style="height:2000px"></div>'));
  };
  await go("never");
  await page.mouse.wheel(0, 900);
  await expect.poll(top).toBeLessThan(-100);

  await go("always");
  await page.mouse.wheel(0, 900);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(500);
  expect(await top()).toBe(0);
  const isClear = () => page.evaluate(() => document.querySelector("#low")!.getBoundingClientRect().top >= document.querySelector("header")!.getBoundingClientRect().bottom);
  await page.evaluate(() => (location.hash = "far"));
  await expect.poll(isClear).toBe(true);
  // Coming up from below, focus lands under the header and not behind it.
  await page.evaluate(() => scrollTo(0, 3000));
  await page.evaluate(() => document.querySelector<HTMLElement>("#low")!.focus());
  await expect.poll(isClear).toBe(true);

  await go("up");
  await page.mouse.move(600, 400);
  await page.mouse.wheel(0, 900);
  await expect.poll(top).toBeLessThan(-40);
  await page.mouse.wheel(0, -200);
  await expect.poll(top).toBe(0);
  await page.mouse.wheel(0, 300);
  await expect.poll(top).toBeLessThan(-40);
  // Someone who goes back to it with the keyboard sees it.
  await page.locator('[data-item="CartLink-header"] a').evaluate((link: HTMLElement) => link.focus({ preventScroll: true }));
  await expect.poll(top).toBe(0);
});

const text = (id: string, en: string, more: Json = {}) => ({ type: "Text", props: { id, visibility, text: { en: `<p>${en}</p>` }, ...more } });
const addBar = () =>
  editFile("layout.json", ({ before }) =>
    before.unshift({ type: "AnnouncementBar", props: { id: "bar", visibility, seconds: 5, style: { scheme: "dark" }, blocks: [text("one", "First"), text("hidden", "Not here", { visibility: { ...visibility, desktop: false } }), text("two", 'Second <a href="https://example.com/">more</a>'), { type: "Button", props: { id: "go", visibility, label: { en: "Go" }, link: page("terms"), look: "outline" } }] } }),
  );

test("announcements take turns, wait on request, and stand still for those who ask for less motion", async ({ page }) => {
  await addBar();
  await page.clock.install();
  await page.goto("/en");
  const item = (id: string) => page.locator(`[data-item="${id}"]`);
  const pause = page.getByRole("button", { name: "Pause announcements" });
  await expect(pause).toBeVisible();
  await expect(item("one")).toBeVisible();
  await expect(item("two")).toBeHidden();
  await expect(item("go")).toBeVisible();
  const height = (await item("bar").boundingBox())!.height;
  await page.clock.runFor(5100);
  await expect(item("two")).toBeVisible();
  await expect(item("one")).toBeHidden();
  expect((await item("bar").boundingBox())!.height).toBe(height);
  // Not while someone is on its link.
  await item("two").getByRole("link").focus();
  await page.clock.runFor(11_000);
  await expect(item("two")).toBeVisible();
  await pause.focus();
  await page.clock.runFor(5100);
  await expect(item("one")).toBeVisible();
  await page.keyboard.press("Enter");
  await page.clock.runFor(20_000);
  await expect(item("one")).toBeVisible();
  await page.getByRole("button", { name: "Play announcements" }).press("Enter");
  await page.clock.runFor(5100);
  await expect(item("two")).toBeVisible();
  expect(await axe(page)).toEqual([]);
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(item("one")).toBeVisible();
  await expect(item("two")).toBeVisible();
  await expect(pause).toBeHidden();
});

test("the cart link counts, and the logo replaces the name", async ({ page }) => {
  await editFile("theme.json", ({ logo }) => (logo.image = { src: "/images/cookies.svg", alt: {}, decorative: false, width: 800, height: 600 }));
  await editFile("layout.json", ({ before }) => (before[0].props.blocks.find(({ type }: Json) => type === "CartLink").props.look = "both"));
  await page.goto("/en/products/ginger-snap");
  const cart = page.locator("header").getByRole("link", { name: "Cart", exact: true });
  await expect(cart).toHaveText("Cart");
  await page.getByRole("button", { name: "Add to cart" }).click();
  await expect(page.locator("header").getByRole("link", { name: "Cart, items: 1" })).toHaveText("Cart1");
  const home = page.locator('[data-item="Logo-header"]').getByRole("link", { name: "Cookie Shop" });
  await expect(home.locator("img")).toHaveJSProperty("complete", true);
  expect((await home.locator("img").boundingBox())!.width).toBe(140);
  await home.click();
  await expect(page).toHaveURL(/\/en$/);
});

test("the header and footer are changed in the editor, and cannot be deleted", async ({ page }) => {
  await editFile("site.json", (site) => (site.email = "hello@example.com"));
  await openEditor(page);
  for (const id of ["Header-store", "Footer-store"]) {
    await inPreview(page, id).click({ position: { x: 3, y: 3 } });
    await expect(settings(page).getByRole("button", { name: "Delete", exact: true })).toBeDisabled();
    await page.keyboard.press("Delete");
    await expect(inPreview(page, id)).toBeVisible();
  }
  // Social links go into the selected footer. Only an address that is safe is kept.
  await button(page, "Add").first().click();
  await button(page, "Add Social links").click();
  const instagram = settings(page).getByRole("group", { name: "Instagram" });
  await instagram.getByRole("button", { name: "Choose where it leads" }).click();
  const box = instagram.getByRole("textbox", { name: "Address" });
  await expect(box).toBeFocused();
  await box.fill("javascript:alert(1)");
  await expect(instagram.getByText("Use an address that starts with")).toBeVisible();
  await box.fill("https://www.instagram.com/cookies");
  await inPreview(page, "Footer-store").click({ position: { x: 3, y: 3 } });
  // The file does not have this setting yet, and the form says what is shown.
  await expect(settings(page).getByRole("group", { name: "Email link" }).getByRole("radio", { name: "Hidden" })).toBeChecked();
  await settings(page).getByRole("group", { name: "Email link" }).getByRole("radio", { name: "Shown" }).check();
  // The announcement bar goes above the header, whatever is selected.
  await button(page, "Add Announcement bar").click();
  await button(page, "Add Text").click();
  await inPreview(page, "Menu-header").click();
  await settings(page).getByLabel("Which menu").selectOption({ label: "Footer" });
  await saveNow(page);
  const { before, after } = await saved("layout.json");
  expect(before.map(({ type }: Json) => type)).toEqual(["AnnouncementBar", "Header"]);
  expect(before[0].props.blocks.map(({ type }: Json) => type)).toEqual(["Text"]);
  expect(before[1].props.panel[0].props.menu).toBe("footer");
  expect(after[0].props.blocks.map(({ type }: Json) => type)).toEqual(["Menu", "SocialLinks"]);

  await page.goto("/en");
  await expect(page.locator("footer").getByRole("link", { name: "Cookie Shop on Instagram" })).toHaveAttribute("href", "https://www.instagram.com/cookies");
  await expect(page.locator("footer").getByRole("link", { name: "hello@example.com" })).toHaveAttribute("href", "mailto:hello@example.com");
  await expect(page.locator("header").getByRole("link", { name: "Privacy" })).toBeVisible();
  expect(await axe(page)).toEqual([]);
});
