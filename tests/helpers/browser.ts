import { readFile } from "node:fs/promises";
import { expect, type Locator, type Page } from "@playwright/test";

import resetFiles, { STORE, writeStore } from "./reset-store";

export { STORE, writeStore };

const ORIGIN = `http://localhost:${process.env.TEST_PORT ?? "3111"}`;
const ADDRESSES = ["products/chocolate-chip", "products/oat-and-raisin", "products/ginger-snap", "collections/cookies"].map((path) => `${ORIGIN}/en/${path}`);

/**
 * The sample store again, and a server that knows it. The development server keeps the list of products and
 * collections it had, and answers once more from the old one, so a test could get a 404 left by the test before it.
 */
export async function resetStore() {
  await resetFiles();
  await expect.poll(() => Promise.all(ADDRESSES.map(async (address) => (await fetch(address)).status)), { timeout: 30_000 }).toEqual(ADDRESSES.map(() => 200));
}
type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- tests reach into files freely
export const saved = async (file: string): Promise<Json> => JSON.parse(await readFile(`${STORE}/content/${file}`, "utf8"));

export const inPreview = (page: Page, id: string) => page.frameLocator("#preview-frame").locator(`[data-item="${id}"]`);
export const inList = (page: Page, id: string) => page.locator(`[data-puck-layer-tree-id="${id}"] > [role="group"]`);
export const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
export const settings = (page: Page) => page.getByRole("region", { name: "Settings" });

export async function openEditor(page: Page, address = "/editor") {
  await page.goto(address);
  await expect(page.locator("#preview-frame")).toBeVisible({ timeout: 30_000 });
  await expect(page.frameLocator("#preview-frame").locator("[data-module]").first()).toBeVisible({ timeout: 20_000 });
  await page.waitForTimeout(1000); // Puck attaches its drag handlers after the first draw
}

export async function openList(page: Page) {
  for (const id of ["Hero-home", "Multicolumn-flavours"]) await page.locator(`[data-puck-layer-tree-id="${id}"] button`).first().click();
  await expect(inList(page, "Text-c1")).toBeVisible();
}

export async function saveNow(page: Page) {
  await button(page, "Save").click();
  await expect(page.getByText(/^Saved at/)).toBeVisible();
}

/** Drag libraries ignore jumps, so move the real mouse in small steps. */
export async function drag(page: Page, from: Locator, to: Locator, offsetY = 0) {
  const [a, b] = [await from.boundingBox(), await to.boundingBox()];
  if (!a || !b) throw new Error("Both items must be on screen");
  const start = { x: a.x + a.width / 2, y: a.y + a.height / 2 };
  const end = { x: b.x + b.width / 2, y: b.y + b.height / 2 + offsetY };
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.waitForTimeout(250);
  for (let step = 1; step <= 25; step++) {
    await page.mouse.move(start.x + ((end.x - start.x) * step) / 25, start.y + ((end.y - start.y) * step) / 25);
    await page.waitForTimeout(20);
  }
  await page.waitForTimeout(300);
  await page.mouse.up();
  await page.waitForTimeout(500);
}

/** The home page with the draft in it, as item IDs per slot. */
export async function draftIds(page: Page) {
  const { modules } = await draftOf(page);
  const ids = (items: Json[] = []) => items.map((item) => item.props.id as string);
  const slot = (id: string, name: string) => ids(modules.find((item: Json) => item.props.id === id)?.props[name]);
  return { modules: ids(modules), hero: slot("Hero-home", "blocks"), column1: slot("Multicolumn-flavours", "column1"), column3: slot("Multicolumn-flavours", "column3") };
}

export async function draftOf(page: Page, file = "content/pages/home.json"): Promise<Json> {
  const text = await page.evaluate(
    (path) =>
      new Promise<string | null>((resolve) => {
        const open = indexedDB.open("openstall");
        open.onsuccess = () => {
          const get = open.result.transaction("draft").objectStore("draft").get("site");
          get.onsuccess = () => {
            open.result.close();
            resolve(get.result?.files[path] ?? null);
          };
        };
      }),
    file,
  );
  return text ? JSON.parse(text) : saved(file.replace("content/", ""));
}
