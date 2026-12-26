import AxeBuilder from "@axe-core/playwright";
import { readdir, readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";
import { button, draftIds, draftOf, inPreview, openEditor, resetStore, saved, saveNow, settings, STORE, writeStore } from "./helpers/browser";

test.beforeEach(resetStore);

const HERO = { position: { x: 4, y: 4 } };
const tab = (page: Page, name: string) => page.getByRole("tab", { name }).click();
const forget = (page: Page) =>
  page.evaluate(async () => {
    localStorage.clear();
    for (const { name } of await indexedDB.databases()) indexedDB.deleteDatabase(name!);
  });
async function openPage(page: Page, name: string) {
  await page.getByLabel("Page", { exact: true }).selectOption({ label: name });
  await expect(page.locator("#preview-frame")).toBeVisible();
  await page.waitForTimeout(1000);
}

test("a save survives clearing the browser, and an unsaved draft survives a reload", async ({ page }) => {
  await openEditor(page);
  await inPreview(page, "Heading-hero").click();
  await settings(page).getByRole("textbox", { name: "Text (English)" }).fill("Fresh today");
  await expect(inPreview(page, "Heading-hero")).toHaveText("Fresh today");
  await expect(page.getByText("Unsaved changes")).toBeVisible();
  await openEditor(page);
  await expect(inPreview(page, "Heading-hero")).toHaveText("Fresh today");
  await saveNow(page);
  const text = (await saved("pages/home.json")).modules[0].props.blocks[0].props.text;
  expect(text.en).toBe("Fresh today");
  expect(text.fr).toBeTruthy();
  await page.goto("/");
  await forget(page);
  await expect(page.getByRole("heading", { name: "Fresh today" })).toBeVisible();
  await openEditor(page);
  await expect(inPreview(page, "Heading-hero")).toHaveText("Fresh today");
  await expect(page.getByText("No changes")).toBeVisible();
});

test("a second tab is held back until it takes over", async ({ page, context }) => {
  await openEditor(page);
  const second = await context.newPage();
  await second.goto("/editor");
  await expect(second.getByRole("dialog", { name: "The editor is open in another tab" })).toBeVisible({ timeout: 15_000 });
  await button(second, "Continue here").click();
  await expect(second.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("dialog", { name: "The editor is open in another tab" })).toBeVisible();
});

test("a save over someone else's keeps the draft and says so", async ({ page }) => {
  await openEditor(page);
  await inPreview(page, "Hero-home").click(HERO);
  await button(page, "Move down").click();
  const terms = await saved("pages/terms.json");
  await writeStore(`${STORE}/content/pages/terms.json`, JSON.stringify({ ...terms, title: { en: "Changed" } }));
  await button(page, "Save").click();
  await expect(page.getByRole("dialog", { name: "Somebody else saved changes" })).toBeVisible();
  page.on("dialog", (dialog) => dialog.dismiss());
  await button(page, "Load the latest and drop my changes").click();
  expect((await draftIds(page)).modules).toEqual(["Multicolumn-flavours", "Hero-home"]);
  await page.getByRole("button", { name: /^Keep my draft/ }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect((await draftIds(page)).modules).toEqual(["Multicolumn-flavours", "Hero-home"]);
});

test("a page is made, renamed, linked and found at its old address", async ({ page }) => {
  await openEditor(page);
  await button(page, "Pages").click();
  const pages = page.getByRole("dialog", { name: "Pages" });
  await pages.getByLabel("Name").fill("Our story");
  await expect(pages.getByLabel("Address")).toHaveValue("our-story");
  for (const bad of ["terms", "editor", "Not ok"]) {
    await pages.getByLabel("Address").fill(bad);
    await expect(pages.getByRole("alert")).toBeVisible();
    await expect(button(page, "Create page")).toBeDisabled();
  }
  await pages.getByLabel("Address").fill("our-story");
  await pages.getByLabel("Start from").selectOption({ label: "A copy of Home" });
  await button(page, "Create page").click();
  await expect(page.getByLabel("Page", { exact: true })).toHaveValue(/^page-/);
  await openPage(page, "Home");
  await inPreview(page, "Button-hero").click();
  await button(page, "Choose where it leads").click();
  await page.getByRole("searchbox", { name: "Search pages" }).fill("our");
  await button(page, "Page: Our story").click();
  await saveNow(page);
  await page.waitForTimeout(1000); // as long as it takes to type the address
  expect((await page.request.get("/en/our-story")).status()).toBe(200);

  await openPage(page, "Our story");
  await settings(page).getByLabel("Address").fill("about");
  await saveNow(page);
  await page.waitForTimeout(1000);
  await page.goto("/en/our-story");
  await expect(page).toHaveURL(/\/en\/about$/);
  await page.goto("/en");
  await expect(page.locator('[data-item="Button-hero"]')).toHaveAttribute("href", "/en/about");
});

test("the footer changes on every page", async ({ page }) => {
  await openEditor(page);
  await inPreview(page, "Footer-store").click();
  await settings(page).getByRole("textbox", { name: "Small print (English)" }).fill("Baked in Montreal");
  await openPage(page, "Terms");
  await expect(inPreview(page, "Footer-store")).toContainText("Baked in Montreal");
  await saveNow(page);
  for (const path of ["/", "/terms", "/privacy"]) {
    await page.goto(path);
    await expect(page.locator("footer")).toContainText("Baked in Montreal");
  }
});

test("a module copies to another page whole, and paste is one undo step", async ({ page }) => {
  await openEditor(page);
  await inPreview(page, "Hero-home").click(HERO);
  await tab(page, "Visibility");
  await page.getByLabel("Show on mobile").click();
  await button(page, "Copy").click();
  await openPage(page, "Terms");
  await button(page, "Paste after").click();
  await page.waitForTimeout(400); // Puck joins steps that follow at once
  await button(page, "Paste after").click();
  const file = "content/pages/terms.json";
  // The page has one module of its own, and the copies come after it.
  await expect.poll(async () => (await draftOf(page, file)).modules.length).toBe(3);
  const [original] = (await draftOf(page)).modules;
  const [, copy, second] = (await draftOf(page, file)).modules;
  const { id, blocks, ...rest } = copy.props;
  const { id: oldId, blocks: oldBlocks, ...oldRest } = original.props;
  expect(rest).toEqual(oldRest);
  expect(blocks.map(({ props }: { props: { text?: unknown } }) => props.text)).toEqual(oldBlocks.map(({ props }: { props: { text?: unknown } }) => props.text));
  expect(new Set([id, oldId, second.props.id]).size).toBe(3);
  await page.waitForTimeout(400);
  await button(page, "Undo").click();
  await expect.poll(async () => (await draftOf(page, file)).modules.length).toBe(2);
  await button(page, "Undo").click();
  await expect.poll(async () => (await draftOf(page, file)).modules.length).toBe(1);
});

test("copy, paste, duplicate and delete by keyboard, in the preview too", async ({ page }) => {
  await openEditor(page);
  const count = async () => (await draftIds(page)).modules.length;
  await inPreview(page, "Multicolumn-flavours").click(HERO);
  await page.keyboard.press("ControlOrMeta+c");
  await page.keyboard.press("ControlOrMeta+v");
  await expect.poll(count).toBe(3);
  await page.keyboard.press("ControlOrMeta+d");
  await expect.poll(count).toBe(4);
  await page.waitForTimeout(400); // Puck records a step a moment after it happens
  await page.keyboard.press("Delete");
  await expect.poll(count).toBe(3);
  await page.waitForTimeout(400);
  await page.keyboard.press("ControlOrMeta+z");
  await expect.poll(count).toBe(4);
});

test("a big phone photo is shown at once, and saved upright, small and without its place", async ({ page }) => {
  // 4000 × 3000 noise is over 12 MB. Orientation 6 means the phone was held upright.
  const noise = Buffer.alloc(4000 * 3000 * 3);
  for (let index = 0; index < noise.length; index++) noise[index] = (Math.random() * 256) | 0;
  const photo = await sharp(noise, { raw: { width: 4000, height: 3000, channels: 3 } })
    .withExif({ IFD0: { Make: "SecretPhone" }, IFD3: { GPSLatitude: "45/1 30/1 0/1", GPSLatitudeRef: "N" } })
    .withMetadata({ orientation: 6 })
    .jpeg({ quality: 95 })
    .toBuffer();
  expect(photo.length).toBeGreaterThan(12_000_000);
  await openEditor(page);
  await inPreview(page, "Hero-home").click(HERO);
  await settings(page).locator('input[type="file"]').first().setInputFiles({ name: "IMG 0001.jpg", mimeType: "image/jpeg", buffer: photo });
  await expect(inPreview(page, "Hero-home").locator("img")).toHaveAttribute("src", /^blob:/, { timeout: 30_000 });
  await settings(page).getByLabel("Description (English)").fill("");
  await settings(page).getByLabel("Description (French)").fill("");
  const decorative = settings(page).getByLabel(/^Decorative/);
  await decorative.uncheck();
  await expect(page.getByText("Describe the photo, or mark it as decorative.")).toBeVisible();
  await decorative.check();
  await saveNow(page);
  const name = (await readdir(`${STORE}/public/images`)).find((file) => file.startsWith("img-0001"))!;
  const file = await readFile(`${STORE}/public/images/${name}`);
  const { width, height, exif, orientation } = await sharp(file).metadata();
  expect(height!).toBeGreaterThan(width!);
  expect(Math.max(width!, height!)).toBeLessThanOrEqual(2400);
  expect([exif, orientation]).toEqual([undefined, undefined]);
  expect(file.length).toBeLessThan(4_000_000);
  const { image } = (await saved("pages/home.json")).modules[0].props;
  expect(image).toMatchObject({ src: `/images/${name}`, width, height });
});

test("an owner cannot move, delete or change what is locked", async ({ page }) => {
  await openEditor(page);
  await inPreview(page, "Hero-home").click(HERO);
  await tab(page, "Locks");
  await page.getByLabel(/^Lock its place/).check();
  await page.getByLabel("Lock all settings").check();
  await saveNow(page);
  await page.route("**/api/editor/content", async (route) => {
    const response = await route.fetch();
    const body = await response.json();
    await route.fulfill({ response, json: { ...body, user: { name: "Ana", role: "owner" } } });
  });
  await openEditor(page);
  const before = await draftIds(page);
  // Puck marks what cannot be dragged as disabled, which it is not for a click.
  await inPreview(page, "Hero-home").click({ ...HERO, force: true });
  await expect(page.getByRole("tab", { name: "Locks" })).toHaveCount(0);
  for (const name of ["Move down", "Delete", "Duplicate"]) await expect(button(page, name)).toBeDisabled();
  await page.keyboard.press("Delete");
  await tab(page, "Visibility");
  await expect(page.getByLabel("Show on mobile")).toBeDisabled();
  await inPreview(page, "Heading-hero").click({ force: true });
  await expect(settings(page).getByText("Heading settings")).toBeVisible();
  await page.keyboard.press("Delete");
  await page.waitForTimeout(500);
  expect(await draftIds(page)).toEqual(before);
  await expect(page.getByText("No changes")).toBeVisible();
});

test("online: versions restore into the draft, and publishing sends what was shown", async ({ page }) => {
  const now = "b".repeat(40);
  const old = "a".repeat(40);
  const sent: unknown[] = [];
  const answer = async (revision: string) => {
    const body = await (await page.request.get("/api/editor/content")).json();
    if (revision === old) body.files["content/pages/home.json"] = body.files["content/pages/home.json"].replace("Small-batch cookies, baked this morning", "The old title");
    return { ...body, revision, site: "live", user: { name: "Ana", role: "developer" } };
  };
  const version = { date: "2026-12-01T10:00:00Z", author: "Ana", message: "Content: Home" };
  await page.route("**/api/editor/**", async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname.replace("/api/editor/", "");
    if (path === "content") return route.fulfill({ json: await answer(url.searchParams.get("revision") ?? now) });
    if (path === "versions") return route.fulfill({ json: { versions: [{ ...version, revision: now }, { ...version, revision: old, published: true }] } });
    if (path === "status") return route.fulfill({ json: { saved: { revision: now, build: "done" }, live: { revision: old, changed: ["content/pages/home.json"], build: "done", running: true, publishedAt: version.date } } });
    if (path === "publish" && route.request().method() === "POST") {
      sent.push(route.request().postDataJSON());
      return route.fulfill({ json: { revision: now } });
    }
    if (path === "publish") return route.fulfill({ json: { saved: now, live: old, changed: [{ path: "content/pages/home.json", author: "Ana" }], history: [{ ...version, revision: old }, { ...version, revision: "c".repeat(40) }] } });
    return route.fallback();
  });
  page.on("dialog", (dialog) => dialog.accept());
  await openEditor(page);
  await expect(page.getByText("Saved changes not published: 1")).toBeVisible();

  await button(page, "Publish").click();
  await expect(page.getByText("last saved by Ana")).toBeVisible();
  await button(page, "Publish now").click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await button(page, "Publish").click();
  await button(page, "Go back to the previous live version").click();
  await expect.poll(() => sent).toEqual([{ saved: now, live: old }, { to: "c".repeat(40), live: old }]);

  await button(page, "Versions").click();
  const versions = page.getByRole("dialog", { name: "Versions" });
  await versions.getByRole("listitem").nth(1).getByRole("button").click();
  await expect(page.frameLocator('iframe[title="Preview"]').getByText("The old title")).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText("No changes")).toBeVisible();
  await button(page, "Restore this version").click();
  await expect(inPreview(page, "Heading-hero")).toHaveText("The old title");
  await expect(page.getByText("Unsaved changes")).toBeVisible();
});

test("the store fits every width, passes the accessibility rules, and leaves hidden items out", async ({ page }) => {
  const home = await saved("pages/home.json");
  const [, text, link] = home.modules[0].props.blocks;
  text.props.visibility.mobile = false;
  link.props.visibility = { desktop: false, tablet: false, mobile: false };
  await writeStore(`${STORE}/content/pages/home.json`, JSON.stringify(home));
  for (const width of [360, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await expect(page.locator('[data-item="Text-hero"]')).toBeVisible({ visible: width > 360 });
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html.slice(0, 160))])).toEqual([]);
  }
  expect(await page.content()).not.toContain("Button-hero");
});
