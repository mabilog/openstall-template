import { expect, test, type Page } from "@playwright/test";
import { button, draftOf, inPreview, openEditor, resetStore, saved, saveNow, settings } from "./helpers/browser";

test.beforeEach(resetStore);

const box = (page: Page) => settings(page).getByRole("textbox", { name: "Custom CSS" });
const css = (page: Page, id: string, name: string, inside = "") =>
  page.frameLocator("#preview-frame").locator(`[data-item="${id}"]${inside}`).first().evaluate((element, property) => getComputedStyle(element).getPropertyValue(property), name);

async function openCss(page: Page, id: string) {
  await inPreview(page, id).click({ position: { x: 4, y: 4 } });
  await page.getByRole("tab", { name: "Style" }).click();
  await expect(box(page)).toBeVisible();
}

test("item CSS beats the module and its settings, reaches its parts, and travels with a copy", async ({ page }) => {
  await openEditor(page);
  await openCss(page, "Multicolumn-flavours");
  const space = settings(page).getByRole("group", { name: "Padding top" });
  await space.getByLabel("Follow the theme").uncheck();
  await space.getByRole("slider").fill("12");
  const other = await css(page, "Hero-home", "padding-top");
  await box(page).fill("padding-top: 5px;\n");
  await button(page, "All columns").click();
  await page.keyboard.type("column-gap: 3px;");
  await expect.poll(() => css(page, "Multicolumn-flavours", "column-gap", " [data-part=columns]")).toBe("3px");
  expect(await css(page, "Multicolumn-flavours", "padding-top")).toBe("5px");
  expect(await css(page, "Hero-home", "padding-top")).toBe(other);
  await box(page).blur();
  await button(page, "Duplicate").click();
  await expect.poll(async () => (await draftOf(page)).modules.length).toBe(3);
  const copy = (await draftOf(page)).modules[2].props.id as string;
  expect(copy).not.toBe("Multicolumn-flavours");
  expect(await css(page, copy, "padding-top")).toBe("5px");
  await saveNow(page);
  await page.goto("/en");
  for (const id of ["Multicolumn-flavours", copy]) await expect(page.locator(`[data-item="${id}"]`)).toHaveCSS("padding-top", "5px");
});

test("an error says what and where, keeps the last version, and holds back the save", async ({ page }) => {
  await openEditor(page);
  await openCss(page, "Hero-home");
  await box(page).fill("padding-top: 7px;");
  await expect.poll(() => css(page, "Hero-home", "padding-top")).toBe("7px");
  await box(page).fill("padding-top: 9px;\nbody:has(&) { color: red }");
  await expect(settings(page).getByText("Line 2: “body:has(&)” may reach outside this item.", { exact: false })).toBeVisible();
  expect(await css(page, "Hero-home", "padding-top")).toBe("7px");
  await button(page, "Save").click();
  await expect(page.getByRole("alert").filter({ hasText: "nothing was saved" })).toContainText("Custom CSS: Hero");
  expect((await saved("pages/home.json")).modules[0].props).not.toHaveProperty("css");
  // It waits, while other work goes on.
  await openCss(page, "Multicolumn-flavours");
  await expect(box(page)).toHaveValue("");
  await openCss(page, "Hero-home");
  await expect(box(page)).toHaveValue(/body:has/);
  await box(page).fill("");
  await expect.poll(async () => "css" in (await draftOf(page)).modules[0].props).toBe(false);
  await expect(page.getByText("No changes")).toBeVisible();
});

test("store CSS is last on the page, and does not touch the editor", async ({ page }) => {
  await openEditor(page);
  const editorFont = () => button(page, "Theme").evaluate((element) => getComputedStyle(element).letterSpacing);
  const before = await editorFont();
  await button(page, "Theme").click();
  const dialog = page.getByRole("dialog", { name: "Theme" });
  const area = dialog.getByRole("textbox", { name: "Custom CSS" });
  await area.fill("@import 'https://evil.example/a.css';");
  await expect(dialog.getByText("Paste the CSS itself", { exact: false })).toBeVisible();
  await area.fill("* { letter-spacing: 2px }");
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect.poll(() => css(page, "Heading-hero", "letter-spacing")).toBe("2px");
  expect(await editorFont()).toBe(before);
  await saveNow(page);
  await page.goto("/en");
  await expect(page.locator('[data-item="Heading-hero"]')).toHaveCSS("letter-spacing", "2px");
  const isAfterFooter = await page.evaluate(() => {
    const own = [...document.querySelectorAll("body style")].find(({ textContent }) => textContent!.includes("letter-spacing: 2px"))!;
    return Boolean(document.querySelector("footer")!.compareDocumentPosition(own) & Node.DOCUMENT_POSITION_FOLLOWING);
  });
  expect(isAfterFooter).toBe(true);
});

test("the server refuses bad CSS sent directly", async ({ page, request }) => {
  await openEditor(page);
  const { revision } = (await (await request.get("/api/editor/content")).json()) as { revision: string };
  const answer = await request.post("/api/editor/save", { data: { base: revision, changes: [{ path: "content/custom.css", content: "</style><script>alert(1)</script>" }] } });
  expect(answer.status()).toBe(422);
  expect(await answer.text()).toContain("may not contain");
});

test("undo takes back typing in the box, a photo that is not there is named, and discarding a page drops its error", async ({ page }) => {
  await openEditor(page);
  await openCss(page, "Hero-home");
  await button(page, "Duplicate").click();
  await expect.poll(async () => (await draftOf(page)).modules.length).toBe(3);
  await openCss(page, "Hero-home");
  await box(page).click();
  await page.keyboard.type("background: url(/images/not-there.webp)");
  await expect(settings(page).getByText("“/images/not-there.webp” is not a photo", { exact: false })).toBeVisible();
  await page.keyboard.press("ControlOrMeta+z");
  await expect(box(page)).not.toHaveValue(/not-there\.webp\)$/);
  expect((await draftOf(page)).modules).toHaveLength(3);

  await box(page).fill("color: ");
  await expect(page.getByText("Something you typed has an error").first()).toBeVisible();
  page.on("dialog", (dialog) => void dialog.accept());
  await button(page, "Changes (1)").click();
  await page.getByRole("dialog").getByRole("button", { name: /^Discard/ }).first().click();
  await expect(page.getByText("No changes")).toBeVisible();
});
