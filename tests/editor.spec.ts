import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { button, draftIds, draftOf, drag, inList, inPreview, openEditor, openList, settings } from "./helpers/browser";

test.beforeEach(async ({ page }) => {
  await openEditor(page);
});

test("a block drags to another module in the scaled preview", async ({ page }) => {
  await drag(page, inPreview(page, "Heading-hero"), inPreview(page, "Text-c1"));
  const after = await draftIds(page);
  expect(after.hero).not.toContain("Heading-hero");
  expect(after.column1).toContain("Heading-hero");
});

test("a block drags to another module in the list", async ({ page }) => {
  await openList(page);
  await drag(page, inList(page, "Text-hero"), inList(page, "Text-c3"));
  const after = await draftIds(page);
  expect(after.hero).not.toContain("Text-hero");
  expect(after.column3).toContain("Text-hero");
});

test("the list shows no stray area and refuses a block at page level", async ({ page }) => {
  await expect(page.getByText("default-zone")).toBeHidden();
  await openList(page);
  const before = await draftIds(page);
  await drag(page, inList(page, "Button-hero"), inList(page, "Hero-home"), -40);
  expect((await draftIds(page)).modules).toEqual(before.modules);
});

test("a module cannot be dropped inside a module", async ({ page }) => {
  await openList(page);
  await drag(page, inList(page, "Multicolumn-flavours"), inList(page, "Text-hero"));
  const { modules, hero } = await draftIds(page);
  expect(modules).toHaveLength(2);
  expect(hero).not.toContain("Multicolumn-flavours");
});

test("modules reorder in the list", async ({ page }) => {
  await drag(page, inList(page, "Multicolumn-flavours"), inList(page, "Hero-home"), -12);
  expect((await draftIds(page)).modules).toEqual(["Multicolumn-flavours", "Hero-home"]);
});

test("moving, duplicating, deleting and undo work with the keyboard only", async ({ page }) => {
  await inPreview(page, "Hero-home").click({ position: { x: 4, y: 4 }, force: true });
  await button(page, "Move down").focus();
  await page.keyboard.press("Enter");
  await expect.poll(async () => (await draftIds(page)).modules).toEqual(["Multicolumn-flavours", "Hero-home"]);
  await expect(button(page, "Undo")).toBeEnabled();
  await button(page, "Undo").press("Enter");
  await expect.poll(async () => (await draftIds(page)).modules).toEqual(["Hero-home", "Multicolumn-flavours"]);

  await inPreview(page, "Hero-home").click({ position: { x: 4, y: 4 }, force: true });
  await button(page, "Duplicate").press("Enter");
  await expect.poll(async () => (await draftIds(page)).modules.length).toBe(3);
  await page.waitForTimeout(400); // Puck records a step a moment after it happens
  await button(page, "Delete").press("Enter");
  await expect.poll(async () => (await draftIds(page)).modules).toEqual(["Hero-home", "Multicolumn-flavours"]);
  await page.waitForTimeout(400);
  await button(page, "Undo").press("Enter");
  await expect.poll(async () => (await draftIds(page)).modules.length).toBe(3);
  await button(page, "Redo").press("Enter");
  await expect.poll(async () => (await draftIds(page)).modules.length).toBe(2);
});

test("fewer columns keep the hidden ones' content", async ({ page }) => {
  await inList(page, "Multicolumn-flavours").locator("button:not([title])").click();
  await page.getByLabel("2", { exact: true }).check();
  await expect(inPreview(page, "Heading-c3")).toHaveCount(0);
  await expect(page.getByText("Fewer columns hide the extra ones")).toBeVisible();
  await page.getByLabel("3", { exact: true }).check();
  await expect(inPreview(page, "Heading-c3")).toBeVisible();
});

test("a column that is not shown leaves the list once it is empty", async ({ page }) => {
  await openList(page);
  const columns = page.locator('[data-puck-layer-tree-id="Multicolumn-flavours"]');
  const listed = () =>
    columns.evaluate((item) =>
      [...item.querySelectorAll<HTMLElement>(":scope > div:not([role]) > div:first-child")]
        .filter((title) => title.offsetHeight > 0)
        .map((title) => title.textContent + (getComputedStyle(title, "::after").content === '"Not shown"' ? ", not shown" : "")),
    );
  await expect.poll(listed).toEqual(["Column 1", "Column 2", "Column 3"]);
  await inList(page, "Multicolumn-flavours").locator("button:not([title])").click();
  await page.getByLabel("2", { exact: true }).check();
  await expect.poll(listed).toEqual(["Column 1", "Column 2", "Column 3, not shown"]);
  await page.waitForTimeout(400); // Puck records an undo step a moment after the change
  await button(page, "Delete that content").click();
  await expect.poll(listed).toEqual(["Column 1", "Column 2"]);
  expect((await draftIds(page)).column3).toEqual([]);
  await page.waitForTimeout(400);
  await button(page, "Undo").click();
  await expect.poll(listed).toEqual(["Column 1", "Column 2", "Column 3, not shown"]);
  await page.getByLabel("4", { exact: true }).check();
  await expect.poll(listed).toEqual(["Column 1", "Column 2", "Column 3", "Column 4"]);
});

test("the page's own settings can be reached while something is selected", async ({ page }) => {
  await inPreview(page, "Heading-hero").click();
  await button(page, "Page settings").click();
  await expect(settings(page).getByLabel("Name (English)", { exact: true })).toHaveValue("Home");
  await expect(button(page, "Page settings")).toHaveCount(0);
});

test("hiding on mobile hides at 360 px only", async ({ page }) => {
  const text = inPreview(page, "Text-hero");
  await text.click();
  await page.getByRole("tab", { name: "Visibility" }).click();
  await page.getByLabel("Show on mobile").click();
  await expect(text).toBeVisible();
  await button(page, "Mobile").click();
  await expect(text).toBeHidden();
  await expect(settings(page).getByText("Not visible at this size")).toBeVisible();
  await button(page, "Tablet").click();
  await expect(text).toBeVisible();
});

test("a mobile text size changes mobile only, and an empty box is ignored", async ({ page }) => {
  const heading = inPreview(page, "Heading-hero");
  await heading.click();
  await page.getByRole("tab", { name: "Style" }).click();
  await page.getByLabel("Mobile text size", { exact: true }).fill("30");
  await expect(heading).toHaveCSS("font-size", "56px");
  await button(page, "Tablet").click();
  await expect(heading).toHaveCSS("font-size", "48px");
  await button(page, "Mobile").click();
  await expect(heading).toHaveCSS("font-size", "30px");
  const box = page.getByLabel("Mobile text size in pixels");
  await box.fill("");
  await box.blur();
  await expect(box).toHaveValue("30");
});

test("the preview has the device's real width and full screen has no controls", async ({ page, context }) => {
  for (const [name, width] of [["Desktop", 1280], ["Tablet", 768], ["Mobile", 360]] as const) {
    await button(page, name).click();
    await expect.poll(() => page.locator("#preview-frame").evaluate((frame: HTMLIFrameElement) => frame.contentWindow!.innerWidth)).toBe(width);
  }
  const [full] = await Promise.all([context.waitForEvent("page"), page.getByRole("link", { name: "Full screen" }).click()]);
  await expect(full.locator('[data-item="Hero-home"]')).toBeVisible({ timeout: 20_000 });
  // The store's own buttons, such as Close in the search window, are inside its items. Any other would be the editor's.
  // Next adds its own button in development, in a shadow root this does not look into.
  expect(await full.evaluate(() => [...document.querySelectorAll("button")].filter((button) => !button.closest("[data-item]")).length)).toBe(0);
});

test("a small window asks for a larger screen", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 800 });
  await expect(page.getByText("The editor needs a larger screen")).toBeVisible();
  await expect(button(page, "Save")).toBeHidden();
});

test("a module is added with the button, and dragged from the Add tab", async ({ page }) => {
  await button(page, "Add").first().click();
  await button(page, "Add Multicolumn").click();
  await expect.poll(async () => (await draftIds(page)).modules.length).toBe(3);
  await drag(page, page.getByText("Hero", { exact: true }).last(), inPreview(page, "Multicolumn-flavours"));
  await expect.poll(async () => (await draftIds(page)).modules.length).toBe(4);
});

test("opening the editor changes nothing and contacts no other site", async ({ page, baseURL }) => {
  const others: string[] = [];
  page.on("request", (request) => {
    if (![baseURL!, "blob:", "data:"].some((start) => request.url().startsWith(start))) others.push(request.url());
  });
  await openEditor(page);
  await inPreview(page, "Hero-home").click({ position: { x: 4, y: 4 } });
  await expect(page.getByText("No changes")).toBeVisible();
  expect(others).toEqual([]);
});

test("the editor's own controls pass the accessibility rules", async ({ page }) => {
  await inPreview(page, "Heading-hero").click();
  for (const tab of ["Content", "Style", "Visibility"]) {
    await page.getByRole("tab", { name: tab }).click();
    // Puck draws the list itself; the rest is ours.
    const { violations } = await new AxeBuilder({ page }).include("header").include("[aria-label=Settings]").withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html.slice(0, 160))])).toEqual([]);
  }
});

test("moving a text right after typing in it does not make the editor loop", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  const box = settings(page).getByRole("textbox", { name: "Text (English)" });
  await inPreview(page, "Text-hero").click();
  for (const direction of ["Move down", "Move up", "Move down", "Move up"]) {
    await box.click();
    await page.keyboard.type("typed ");
    await button(page, direction).click();
  }
  await page.waitForTimeout(1000);
  expect(errors).toEqual([]);
  const { modules } = await draftOf(page);
  expect(JSON.stringify(modules).match(/typed /g)).toHaveLength(4);
});

test("a click on a link in the preview selects its item and does not leave the page", async ({ page }) => {
  await openEditor(page);
  await inPreview(page, "Button-hero").click();
  await expect(page.getByRole("heading", { name: "Button settings" })).toBeVisible();
  // Puck itself covers the links inside an item, so this click lands on the header's menu.
  await page.frameLocator("#preview-frame").getByRole("link", { name: "Shipping" }).first().click({ force: true });
  await page.waitForTimeout(1000); // time for the store page to arrive, had the link been followed
  await expect(inPreview(page, "Button-hero")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Menu settings" })).toBeVisible();
});

test("the Shop menu opens its screens, also in Safari, which does not focus a clicked button", async ({ page }) => {
  await openEditor(page);
  await page.getByText("Shop", { exact: true }).click();
  await button(page, "Menus").click();
  await expect(page.getByRole("dialog", { name: "Menus" })).toBeVisible();
});
