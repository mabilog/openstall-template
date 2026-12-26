import { expect, test, type Locator, type Page } from "@playwright/test";
import { itemRootProps, VISIBLE_EVERYWHERE, type ItemStyle } from "../builder/store/item";
import { button, draftOf, inPreview, openEditor, resetStore, saved, saveNow, settings } from "./helpers/browser";

test.beforeEach(resetStore);

const NAMES = ["background-color", "padding-top", "padding-bottom", "padding-left", "margin-top", "border-top-width", "border-top-left-radius", "text-align", "align-self", "max-width", "font-size", "color"];
const look = (item: Locator) => item.evaluate((element, names) => Object.fromEntries(names.map((name) => [name, getComputedStyle(element).getPropertyValue(name)])), NAMES);
const looks = (items: Locator) =>
  items.evaluateAll((elements, names) => Object.fromEntries(elements.map((element) => [element.getAttribute("data-item"), names.map((name) => getComputedStyle(element).getPropertyValue(name)).join("; ")])), NAMES);

/** Puts an item with no style code of its own on the store page, as a new custom module would draw it. */
async function bare(page: Page, kind: "module" | "block", style: ItemStyle) {
  const { ref: _ref, style: variables, ...attributes } = itemRootProps({ id: "bare", name: "Bare", kind, visibility: VISIBLE_EVERYWHERE, style, scheme: style.scheme });
  // Read at once, before the page can draw itself again and take the item away.
  return page.evaluate(
    ([all, values, names]) => {
      document.querySelector('[data-item="bare"]')?.remove();
      const element = document.createElement("section");
      for (const [name, value] of Object.entries(all)) if (value !== undefined) element.setAttribute(name, value);
      for (const [name, value] of Object.entries(values)) element.style.setProperty(name, value);
      element.textContent = "Bare";
      document.querySelector("main")!.append(element);
      return Object.fromEntries(names.map((name) => [name, getComputedStyle(element).getPropertyValue(name)]));
    },
    [attributes as Record<string, string | undefined>, (variables ?? {}) as Record<string, string>, NAMES] as const,
  );
}

test("a module with no style code of its own gets every setting", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/en");
  expect(await bare(page, "module", {})).toMatchObject({ "padding-top": "0px", "border-top-width": "0px", "background-color": "rgba(0, 0, 0, 0)" });
  const all: ItemStyle = { background: "#112233", paddingTop: 24, paddingBottom: 72, radius: 12, border: true, align: "right", width: "narrow" };
  expect(await bare(page, "module", all)).toMatchObject({
    "background-color": "rgb(17, 34, 51)", "padding-top": "24px", "padding-bottom": "72px", "border-top-left-radius": "12px",
    "border-top-width": "1px", "text-align": "right", "padding-left": "280px",
  });
  expect(await bare(page, "module", { scheme: "dark" })).toMatchObject({ "background-color": "rgb(43, 29, 20)" });
  expect(await bare(page, "module", { width: "full" })).toMatchObject({ "padding-left": "50px" });
  expect(await bare(page, "block", { marginTop: 48, width: "narrow", align: "center" })).toMatchObject({ "margin-top": "48px", "max-width": "480px", "text-align": "center", "align-self": "center" });
  await page.setViewportSize({ width: 360, height: 800 });
  // 60% of the desktop size
  expect(parseFloat((await bare(page, "module", all))["padding-bottom"]!)).toBeCloseTo(43.2, 1);
});

test("style settings are saved, look the same in the store, and touch nothing else", async ({ page }) => {
  await openEditor(page);
  const others = page.frameLocator("#preview-frame").locator('[data-item]:not([data-item="Text-c1"])');
  const before = await looks(others);
  await inPreview(page, "Text-c1").click();
  await page.getByRole("tab", { name: "Style" }).click();
  const panel = settings(page);
  const size = (name: string) => panel.getByRole("group", { name, exact: true });
  await expect(size("Margin top").getByRole("slider")).toHaveCount(0);
  await size("Margin top").getByLabel("Follow the module").uncheck();
  await size("Margin top").getByRole("slider").fill("32");
  await size("Rounded corners").getByLabel("Follow the module").uncheck();
  await size("Rounded corners").getByRole("spinbutton").fill("999"); // over the limit, so not used
  await size("Rounded corners").getByRole("spinbutton").fill("16");
  await panel.getByRole("group", { name: "Border" }).getByLabel("Show").check();
  await panel.getByRole("group", { name: "Width" }).getByLabel("Narrow").check();
  await panel.getByRole("textbox", { name: "Background colour", exact: true }).fill("#4a4a4b");
  await panel.getByRole("textbox", { name: "Background colour", exact: true }).blur();
  await expect(panel.getByText("Below 4.5 to 1", { exact: false }).first()).toBeVisible();
  expect(await looks(others)).toEqual(before);

  await saveNow(page);
  const text = async () => (await saved("pages/home.json")).modules[1].props.column1.find((item: { type: string }) => item.type === "Text").props;
  expect((await text()).style).toEqual({ background: "#4a4a4b", border: true, marginTop: 32, radius: 16, width: "narrow" });

  const preview: Record<string, unknown> = {};
  for (const [device, width] of [["Desktop", 1280], ["Tablet", 768], ["Mobile", 360]] as const) {
    await button(page, device).click();
    await expect.poll(() => page.locator("#preview-frame").evaluate((frame) => (frame as HTMLIFrameElement).contentWindow!.innerWidth)).toBe(width);
    preview[width] = { ...(await looks(others)), own: await look(inPreview(page, "Text-c1")) };
  }
  const store = await page.context().newPage();
  for (const width of [1280, 768, 360]) {
    await store.setViewportSize({ width, height: 900 });
    await store.goto("/en");
    expect({ ...(await looks(store.locator('[data-item]:not([data-item="Text-c1"])'))), own: await look(store.locator('[data-item="Text-c1"]')) }).toEqual(preview[width]);
  }

  // Back to the start: every trace leaves the file.
  for (const name of ["Margin top", "Rounded corners"]) await size(name).getByLabel("Follow the module").check();
  for (const name of ["Border", "Width"]) await panel.getByRole("group", { name }).getByLabel("Follow the module").check();
  await panel.getByRole("button", { name: "Back to the theme's background" }).click();
  await expect.poll(async () => "style" in (await draftOf(page)).modules[1].props.column1[1].props).toBe(false);
  await saveNow(page);
  expect(await text()).not.toHaveProperty("style");
});

test("a space that stops following the theme starts at the size it had", async ({ page }) => {
  await openEditor(page);
  await inPreview(page, "Hero-home").click({ position: { x: 4, y: 4 } });
  await page.getByRole("tab", { name: "Style" }).click();
  const top = () => inPreview(page, "Hero-home").evaluate((element) => getComputedStyle(element).paddingTop);
  const before = await top();
  const space = settings(page).getByRole("group", { name: "Padding top" });
  await space.getByLabel("Follow the theme").uncheck();
  await expect(space.getByRole("spinbutton")).toHaveValue(String(parseFloat(before)));
  expect(parseFloat(before)).toBeGreaterThan(0);
  expect(await top()).toBe(before);
  await space.getByRole("slider").press("ArrowRight");
  await expect.poll(top).toBe(`${parseFloat(before) + 4}px`);
});

test("a narrow block with its own alignment stands where its text does", async ({ page }) => {
  await openEditor(page);
  const heading = inPreview(page, "Heading-hero");
  await heading.click();
  await page.getByRole("tab", { name: "Style" }).click();
  await settings(page).getByRole("group", { name: "Width" }).getByLabel("Narrow").check();
  /** How much of the free space is to the left of the box: 0, a half, or 1. */
  const place = () =>
    heading.evaluate((element) => {
      const [box, around] = [element.getBoundingClientRect(), element.parentElement!.getBoundingClientRect()];
      return Math.round(((box.left - around.left) / (around.width - box.width)) * 100) / 100;
    });
  for (const [name, share] of [["Center", 0.5], ["Right", 1], ["Left", 0]] as const) {
    await settings(page).getByRole("group", { name: "Alignment" }).getByLabel(name).check();
    await expect.poll(place, name).toBe(share);
  }
});
