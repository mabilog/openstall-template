import { readdir, readFile, rm } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import sharp from "sharp";
import { button, inPreview, openEditor, resetStore, saved, saveNow, STORE, writeStore } from "./helpers/browser";

test.beforeEach(resetStore);

type Parts = Record<string, Uint8Array>;
const contentFiles = async (): Promise<Record<string, string>> => {
  const names = (await readdir(`${STORE}/content`, { recursive: true })).filter((name) => /\.(json|css)$/.test(name)).sort();
  return Object.fromEntries(await Promise.all(names.map(async (name) => [name, await readFile(`${STORE}/content/${name}`, "utf8")])));
};
const openScreen = async (page: Page) => {
  await page.getByText("Shop", { exact: true }).click();
  await button(page, "Export and import").click();
  return page.getByRole("dialog", { name: "Export and import" });
};
async function exported(page: Page, name: string | RegExp): Promise<Parts> {
  const dialog = await openScreen(page);
  const [download] = await Promise.all([page.waitForEvent("download"), dialog.getByRole("button", { name }).click()]);
  expect(download.suggestedFilename()).toMatch(/^openstall-(store|page-[a-z0-9-]+)-\d{4}-\d\d-\d\d\.zip$/);
  await expect(dialog.getByText("The file is in your downloads.")).toBeVisible();
  const parts = unzipSync(new Uint8Array(await readFile(await download.path())));
  await button(page, "Close").click();
  return parts;
}
async function choose(page: Page, parts: Parts | Buffer) {
  const dialog = await openScreen(page);
  const buffer = Buffer.isBuffer(parts) ? parts : Buffer.from(zipSync(parts));
  await dialog.getByLabel("File to import").setInputFiles({ name: "store.zip", mimeType: "application/zip", buffer });
  return dialog;
}
const json = (parts: Parts, path: string) => JSON.parse(strFromU8(parts[path]!));
const change = (parts: Parts, path: string, edit: (file: ReturnType<typeof json>) => void): Parts => {
  const file = json(parts, path);
  edit(file);
  return { ...parts, [path]: strToU8(JSON.stringify(file)) };
};
const HOME = "content/pages/home.json";
const visibility = { desktop: true, tablet: true, mobile: true };

test("a store moves to another project and is the same there, locks included", async ({ page }) => {
  test.setTimeout(120_000);
  const home = await saved("pages/home.json");
  home.modules[0].props.locks = { position: true, settings: ["image"] };
  await writeStore(`${STORE}/${HOME}`, JSON.stringify(home));
  const photo = await sharp({ create: { width: 60, height: 40, channels: 3, background: "#c96" } }).webp().toBuffer();
  await writeStore(`${STORE}/public/images/shop-front.webp`, photo);
  const theme = await saved("theme.json");
  theme.logo.image = { src: "/images/shop-front.webp", alt: { en: "Cookies" }, decorative: false, width: 60, height: 40 };
  await writeStore(`${STORE}/content/theme.json`, JSON.stringify(theme));
  await openEditor(page);
  const parts = await exported(page, "Export the whole store");
  const manifest = json(parts, "manifest.json");
  expect(manifest).toMatchObject({ format: "openstall", formatVersion: 1, kind: "store" });
  await page.goto("/en");
  await page.waitForLoadState("networkidle");
  const before = await page.screenshot({ fullPage: true });

  // Another project: a page more, other colours, and without the photo.
  await resetStore();
  await rm(`${STORE}/public/images/shop-front.webp`, { force: true });
  const terms = await saved("pages/terms.json");
  await writeStore(`${STORE}/content/pages/page-old.json`, JSON.stringify({ ...terms, id: "page-old", slug: "old", title: { en: "Old page" }, modules: [] }));
  await openEditor(page);
  const dialog = await choose(page, parts);
  await expect(dialog.getByRole("listitem").filter({ hasText: "Old page" })).toContainText("Removed");
  await expect(dialog.getByText("New photos: 1")).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).include("dialog").analyze();
  expect(violations.map(({ id }) => id)).toEqual([]);
  await button(page, "Put it in my draft").click();
  await expect(page.getByText("Unsaved changes")).toBeVisible();
  await expect(inPreview(page, "Logo-header").locator("img")).toBeVisible();
  expect(Object.keys(await contentFiles())).toContain("pages/page-old.json"); // only a draft so far
  await saveNow(page);

  const again = await exported(page, "Export the whole store");
  const content = (all: Parts) => Object.fromEntries(Object.entries(all).filter(([path]) => path !== "manifest.json").map(([path, bytes]) => [path, Buffer.from(bytes).toString("base64")]));
  expect(content(again)).toEqual(content(parts));
  expect((await saved("pages/home.json")).modules[0].props.locks).toEqual(home.modules[0].props.locks);
  await page.goto("/en");
  await page.waitForLoadState("networkidle");
  expect((await page.screenshot({ fullPage: true })).equals(before)).toBe(true);
});

test("a drawing this project lacks becomes a photo, and its script does not come along", async ({ page }) => {
  await openEditor(page);
  let parts = await exported(page, "Export the whole store");
  const src = "/images/star.svg";
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 20" onload="alert(1)"><script>alert(1)</script><rect width="40" height="20" fill="#ff0000"/></svg>';
  parts = change({ ...parts, "public/images/star.svg": strToU8(svg) }, HOME, (home) => (home.modules[0].props.image = { src, alt: { en: "Star" }, decorative: false, width: 40, height: 20 }));
  const dialogs: string[] = [];
  page.on("dialog", (dialog) => (dialogs.push(dialog.message()), dialog.accept()));
  const dialog = await choose(page, parts);
  await expect(dialog.getByText("Drawings that become photos: star.svg")).toBeVisible();
  await button(page, "Put it in my draft").click();
  await saveNow(page);
  const { image } = (await saved("pages/home.json")).modules[0].props;
  expect(image).toMatchObject({ alt: { en: "Star" }, width: 2400, height: 1200 });
  // Safari cannot write WebP.
  expect(image.src).toMatch(/^\/images\/star-[0-9a-f]{10}\.(webp|jpg)$/);
  const images = await readdir(`${STORE}/public/images`);
  expect(images).not.toContain("star.svg");
  expect(images).toContain("cookies.svg"); // it was here already, so it stays a drawing
  const { data, info } = await sharp(await readFile(`${STORE}/public${image.src}`)).raw().toBuffer({ resolveWithObject: true });
  expect(info).toMatchObject({ width: 2400, height: 1200 });
  const middle = (600 * 2400 + 1200) * info.channels;
  expect(data[middle]).toBeGreaterThan(240);
  expect(data[middle + 1]).toBeLessThan(15);
  expect(dialogs).toEqual([]);
});

test("harmful files are refused, and nothing changes", async ({ page }) => {
  await openEditor(page);
  const parts = await exported(page, "Export the whole store");
  const cases: [Parts | Buffer, string][] = [
    [{ ...parts, "../../package.json": strToU8("{}") }, "something that does not belong"],
    [{ ...parts, "public/images/evil.js": strToU8("alert(1)") }, "something that does not belong"],
    [{ ...parts, "content/custom.css": new Uint8Array(50_000_000) }, "This is too large"],
    [{ ...change(parts, HOME, (home) => (home.modules[0].props.image.src = "/images/fake.webp")), "public/images/fake.webp": strToU8("<script>alert(1)</script>") }, "cannot be read"],
    [Buffer.from("hello"), "not a file exported from Openstall"],
  ];
  for (const [file, text] of cases) {
    const dialog = await choose(page, file);
    await expect(dialog.getByRole("alert")).toContainText(text);
    await expect(button(page, "Put it in my draft")).toHaveCount(0);
    await button(page, "Close").click();
  }
  await expect(page.getByText("No changes")).toBeVisible();
});

test("an owner imports a page with a module this project lacks, and cannot import a store", async ({ page }) => {
  await openEditor(page);
  const store = await exported(page, "Export the whole store");
  await page.getByLabel("Page", { exact: true }).selectOption("terms");
  await page.waitForTimeout(1000);
  const terms = await exported(page, /^Export this page/);
  expect(Object.keys(terms).filter((path) => path.startsWith("content/"))).toEqual(["content/pages/terms.json"]);
  const countdown = { type: "Countdown", props: { id: "Countdown-1", visibility, until: "2027-01-01" } };
  const button1 = { type: "Button", props: { id: "Button-1", visibility, label: { en: "Go" }, look: "filled", link: { kind: "product", productId: "gone" } } };
  const parts = change(terms, "content/pages/terms.json", (file) => {
    file.modules.push(countdown, { type: "RichText", props: { id: "RichText-1", visibility, blocks: [button1, { type: "Ribbon", props: { id: "Ribbon-1", visibility, colour: "red" } }], locks: { position: true } } });
  });

  await page.route("**/api/editor/content*", async (route) => {
    const answer = await (await route.fetch()).json();
    await route.fulfill({ json: { ...answer, user: { name: "Sam", role: "owner" } } });
  });
  await openEditor(page);
  const refused = await choose(page, store);
  await expect(refused.getByRole("alert")).toContainText("Only a developer can import a whole store.");
  await button(page, "Close").click();

  const dialog = await choose(page, parts);
  await expect(dialog.getByText("This project has no code for: Countdown, Ribbon.")).toBeVisible();
  await expect(dialog.getByText("It gets the address /terms-2.")).toBeVisible();
  await expect(dialog.getByRole("listitem").filter({ hasText: /^Button on/ })).toBeVisible();
  await button(page, "Put it in my draft").click();
  await expect(page.getByLabel("Page", { exact: true })).toHaveValue(/^page-/);
  await expect(page.frameLocator("#preview-frame").getByText("Countdown: this project has no code for this part.")).toBeVisible();
  await saveNow(page);
  const files = await contentFiles();
  const [, text] = Object.entries(files).find(([name]) => /^pages\/page-/.test(name))!;
  const page2 = JSON.parse(text);
  expect(page2.slug).toBe("terms-2");
  const [own, rich] = page2.modules.slice(-2);
  expect(own).toMatchObject({ type: "Countdown", props: { until: "2027-01-01" } });
  expect(own.props.id).not.toBe("Countdown-1");
  expect(rich.props.blocks[1]).toMatchObject({ type: "Ribbon", props: { colour: "red" } });
  expect(rich.props.locks).toBeUndefined();
  await page.waitForTimeout(1000);
  // The store leaves out both, and shows the rest.
  await page.goto("/en/terms-2");
  await expect(page.locator('[data-module="rich-text"]').last().getByText("Go", { exact: true })).toBeVisible();
  await expect(page.getByText("no code for this part")).toHaveCount(0);
});

test("an import can be dropped before it is saved, and unsaved changes are not exported", async ({ page }) => {
  await openEditor(page);
  const before = await contentFiles();
  const parts = change(await exported(page, "Export the whole store"), "content/site.json", (site) => (site.name = "Imported shop"));
  await choose(page, parts);
  await button(page, "Put it in my draft").click();
  await expect(page.getByText("Unsaved changes")).toBeVisible();
  await expect((await openScreen(page)).getByText("You have changes that are not saved.")).toBeVisible();
  await button(page, "Close").click();
  expect(json(await exported(page, "Export the whole store"), "content/site.json").name).not.toBe("Imported shop");
  page.on("dialog", (dialog) => dialog.accept());
  await button(page, "Changes (1)").click();
  await button(page, "Discard everything").click();
  await expect(page.getByText("No changes")).toBeVisible();
  expect(await contentFiles()).toEqual(before);
});
