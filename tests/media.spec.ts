import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import {
  button,
  inList,
  openEditor,
  resetStore,
  saved,
  saveNow,
  settings,
  STORE,
  writeStore,
} from "./helpers/browser";

test.beforeEach(resetStore);

type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- tests reach into files freely
async function put(modules: Json[]) {
  const path = `${STORE}/content/pages/terms.json`;
  await writeStore(
    path,
    JSON.stringify({ ...JSON.parse(await readFile(path, "utf8")), modules }),
  );
}

const ID = "dQw4w9WgXcQ";
const visibility = { desktop: true, tablet: true, mobile: true };
const item = (type: string, id: string, props: Json = {}): Json => ({
  type,
  props: { id, visibility, ...props },
});
const both = (text: string) => ({ en: text, fr: text });
const photo = (name: string, alt?: string) => ({
  src: `/images/${name}.svg`,
  alt: alt ? both(alt) : {},
  decorative: !alt,
  width: 800,
  height: 600,
});
const terms = { kind: "page", pageId: "terms" };
const slide = (id: string, props: Json = {}) =>
  item("Slide", id, {
    heading: both(`Heading ${id}`),
    image: photo("cookies"),
    darken: 70,
    link: terms,
    ...props,
  });
const slideshow = (props: Json = {}) =>
  item("Slideshow", "show", {
    slides: [slide("one"), slide("two", { image: null }), slide("three")],
    ...props,
  });
const gallery = (props: Json = {}) =>
  item("Gallery", "gallery", {
    columns: 5,
    images: [
      item("Image", "g1", { image: photo("cookies", "A tray") }),
      item("Image", "g2", { image: photo("ginger-snap"), link: terms }),
      item("Image", "g3", { image: photo("ginger-snap") }),
    ],
    ...props,
  });
const video = (props: Json = {}) =>
  item("VideoSection", "section", {
    video: [
      item("Video", "video", {
        video: { service: "youtube", id: ID, start: 75 },
        cover: photo("chocolate-chip"),
        title: both("Baking"),
        ...props,
      }),
    ],
  });

const axe = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  return violations.map(({ id, nodes }) => [
    id,
    nodes.map(({ html }) => html.slice(0, 160)),
  ]);
};
/** Which slide is in sight, once the row has come to rest. */
const inSight = (page: Page) =>
  page
    .locator('[data-item="show"] [data-block="slide"]')
    .evaluateAll((slides) =>
      slides
        .filter((own) => Math.abs(own.getBoundingClientRect().left) < 2)
        .map((own) => own.getAttribute("data-item"))
        .join(),
    );
/** A stand-in for YouTube, so that no test needs it. */
const fakeYouTube = (page: Page) =>
  page.route(/youtube|ytimg/, (route) =>
    route.request().resourceType() === "image"
      ? // As YouTube does: 120 px wide when there is no large picture.
        route.fulfill({
          status: route.request().url().includes("maxres") ? 404 : 200,
          contentType: "image/svg+xml",
          body: `<svg xmlns="http://www.w3.org/2000/svg" width="${route.request().url().includes("maxres") ? 120 : 480}" height="90"/>`,
        })
      : route.fulfill({
          contentType: "text/html",
          body: "<title>player</title><button>Player</button>",
        }),
  );

test("slideshow, gallery and video fit every width, language and scheme", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const long = both(
    "Une diapositive avec un titre nettement plus long que d’habitude, anticonstitutionnellement",
  );
  for (const scheme of ["plain", "tint", "dark"]) {
    const style = { scheme };
    await put([
      slideshow({
        style,
        marks: scheme === "tint" ? "numbers" : "dots",
        slides: [
          slide("one", { heading: long, text: long, label: long }),
          slide("two", { heading: {}, text: {}, label: {} }),
          slide("three"),
        ],
      }),
      gallery({ style }),
      { ...video(), props: { ...video().props, style } },
      item("CustomSection", "custom", {
        style,
        blocks: [
          item("Video", "short", {
            video: { service: "youtube", id: ID, start: 0, tall: true },
            cover: photo("cookies"),
          }),
        ],
      }),
    ]);
    for (const locale of ["en", "fr"]) {
      for (const width of [360, 768, 1280]) {
        const where = `${scheme} ${locale} ${width}`;
        await page.setViewportSize({ width, height: 900 });
        await page.goto(`/${locale}/terms`);
        await expect(
          page
            .locator('[data-item="show"] [data-part="controls"] button')
            .first(),
          where,
        ).toBeVisible();
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
          where,
        ).toBe(width);
        const frame = (await page
          .locator('[data-item="video"] [data-part="frame"]')
          .boundingBox())!;
        expect(frame.width / frame.height, where).toBeCloseTo(16 / 9, 1);
        const tall = (await page
          .locator('[data-item="short"] [data-part="frame"]')
          .boundingBox())!;
        expect(tall.width / tall.height, where).toBeCloseTo(9 / 16, 1);
        if (width !== 768) expect(await axe(page), where).toEqual([]);
        if (process.env.SHOTS)
          await page.screenshot({
            path: `${process.env.SHOTS}/media-${scheme}-${locale}-${width}.png`,
            fullPage: true,
          });
      }
    }
  }
});

test("with a cover photo, nothing contacts YouTube until someone presses play", async ({
  page,
}) => {
  await put([video()]);
  const asked: string[] = [];
  page.on(
    "request",
    (request) =>
      void (
        new URL(request.url()).hostname !== "localhost" &&
        asked.push(request.url())
      ),
  );
  await fakeYouTube(page);
  await page.goto("/en/terms");
  const play = page.getByRole("button", { name: "Play video: Baking" });
  await play.hover();
  await page.waitForLoadState("networkidle");
  expect(asked).toEqual([]);
  expect(await page.content()).not.toMatch(
    /<(link|script|iframe|img)[^>]*youtube/i,
  );
  await play.press("Enter");
  const frame = page.locator('[data-item="video"] iframe');
  await expect(frame).toHaveAttribute(
    "src",
    `https://www.youtube-nocookie.com/embed/${ID}?autoplay=1&playsinline=1&rel=0&start=75`,
  );
  await expect(frame).toHaveAttribute("title", "Baking");
  await expect(frame).toHaveAttribute("allowfullscreen", "");
  await expect(frame).toBeFocused();
  await expect.poll(() => asked.length).toBeGreaterThan(0);
  expect(
    asked.filter(
      (url) => !url.startsWith("https://www.youtube-nocookie.com/embed/"),
    ),
  ).toEqual([]);
});

test("without a cover, the picture is YouTube's, and the player still waits for play", async ({
  page,
}) => {
  await put([video({ cover: null })]);
  const asked: string[] = [];
  page.on("request", (request) => void asked.push(request.url()));
  await fakeYouTube(page);
  await page.goto("/en/terms");
  const block = page.locator('[data-item="video"]');
  // The large picture is missing here, so the small one takes its place.
  await expect(block.locator("img")).toHaveAttribute(
    "src",
    `https://i.ytimg.com/vi/${ID}/hqdefault.jpg`,
  );
  await expect(block.locator("img")).toHaveAttribute("loading", "eager");
  expect(asked.join()).toContain(`/vi/${ID}/maxresdefault.jpg`);
  expect(asked.join()).not.toContain("youtube");
  await block.getByRole("button", { name: "Play video: Baking" }).click();
  await expect(block.locator("iframe")).toBeFocused();
});

test("a video without a link shows nothing to shoppers", async ({ page }) => {
  await put([video({ video: null })]);
  await page.goto("/en/terms");
  await expect(page.locator('[data-item="section"]')).toBeAttached();
  await expect(page.locator('[data-item="video"]')).toHaveCount(0);
});

test("the slideshow works with buttons, marks and arrow keys, and says where it is", async ({
  page,
}) => {
  await put([slideshow()]);
  await page.goto("/en/terms");
  const show = page.locator('[data-item="show"]');
  const status = show.getByRole("status");
  await show.getByRole("button", { name: "Next slide" }).click();
  await expect.poll(() => inSight(page)).toBe("two");
  await expect(status).toHaveText("Slide 2 of 3");
  await expect(
    show.getByRole("button", { name: "Slide 2 of 3" }),
  ).toHaveAttribute("aria-current", "true");
  await expect(
    show.getByRole("button", { name: "Pause the slideshow" }),
  ).toHaveCount(0);
  await show.getByRole("button", { name: "Slide 3 of 3" }).press("Enter");
  await expect.poll(() => inSight(page)).toBe("three");
  await show.getByRole("button", { name: "Next slide" }).click();
  await expect.poll(() => inSight(page)).toBe("one");
  await show
    .getByRole("group", { name: "Slides", exact: true })
    .press("ArrowRight");
  await expect.poll(() => inSight(page)).toBe("two");
  await show
    .getByRole("group", { name: "Slides", exact: true })
    .press("ArrowLeft");
  await expect.poll(() => inSight(page)).toBe("one");
  // Tab reaches a button on a slide that is out of sight, and brings the slide along.
  await show.locator('[data-item="three"] a').focus();
  await expect.poll(() => inSight(page)).toBe("three");
});

test("a finger swipes the slides, and they scroll without JavaScript", async ({
  browser,
}) => {
  await put([slideshow()]);
  const phone = await browser.newContext({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 360, height: 740 },
  });
  const page = await phone.newPage();
  await page.goto("/en/terms");
  await expect(
    page.locator('[data-item="show"] [data-part="controls"] button').first(),
  ).toBeVisible();
  const box = (await page.locator('[data-item="show"]').boundingBox())!;
  await page.evaluate(() =>
    addEventListener(
      "touchstart",
      () => (document.documentElement.dataset.touched = "yes"),
      { passive: true },
    ),
  );
  // Plain finger events: Chromium's ready-made swipe did nothing on GitHub's Linux machines.
  const session = await phone.newCDPSession(page);
  const finger = (type: "touchStart" | "touchMove" | "touchEnd", x?: number) =>
    session.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: x === undefined ? [] : [{ x, y: box.y + 120 }],
    });
  await finger("touchStart", 300);
  for (let x = 280; x >= 80; x -= 20) {
    await finger("touchMove", x);
    await page.waitForTimeout(16);
  }
  await finger("touchEnd");
  await expect(
    page.locator("html"),
    "the finger reached the page",
  ).toHaveAttribute("data-touched", "yes");
  await expect.poll(() => inSight(page)).toBe("two");
  await expect(
    page.getByRole("button", { name: "Slide 2 of 3" }),
  ).toHaveAttribute("aria-current", "true");
  await phone.close();

  const plain = await browser.newContext({ javaScriptEnabled: false });
  const still = await plain.newPage();
  await still.goto("/en/terms");
  await expect(still.locator('[data-part="controls"]')).toBeHidden();
  await still
    .locator('[data-item="show"]')
    .hover({ position: { x: 200, y: 200 } });
  await still.mouse.wheel(1500, 0);
  await expect.poll(() => inSight(still)).toBe("two");
  await plain.close();
});

test("slides change by themselves only when asked to, and never for those who want less motion", async ({
  page,
}) => {
  await put([slideshow({ seconds: 3 })]);
  await page.goto("/en/terms");
  const pause = page.getByRole("button", { name: "Pause the slideshow" });
  await expect(pause).toBeVisible();
  await expect.poll(() => inSight(page), { timeout: 6000 }).toBe("two");
  expect(await axe(page)).toEqual([]);
  // Not while someone points at it.
  await page
    .locator('[data-item="show"]')
    .hover({ position: { x: 200, y: 200 } });
  const now = await inSight(page);
  await page.waitForTimeout(3500);
  expect(await inSight(page)).toBe(now);
  await pause.click();
  await page.mouse.move(700, 1700);
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await page.waitForTimeout(3500);
  expect(await inSight(page)).toBe(now);
  await expect(
    page.getByRole("button", { name: "Play the slideshow" }),
  ).toBeVisible();

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await expect(page.getByRole("button", { name: "Next slide" })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Pause the slideshow" }),
  ).toHaveCount(0);
  await page.waitForTimeout(3500);
  expect(await inSight(page)).toBe("one");
});

test("a gallery photo opens larger, closes with Escape and gives focus back", async ({
  page,
}) => {
  await put([gallery()]);
  await page.goto("/en/terms");
  const open = page.getByRole("button", { name: "View larger: A tray" });
  await open.press("Enter");
  const large = page.getByRole("dialog", { name: "View larger: A tray" });
  await expect(large.getByRole("img", { name: "A tray" })).toBeVisible();
  await expect(large.getByRole("button")).toHaveCount(1);
  expect(await axe(page)).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(large).toBeHidden();
  await expect(open).toBeFocused();
  await open.click();
  await large.getByRole("button", { name: "Close" }).click();
  await expect(open).toBeFocused();
  // A photo with a link keeps its link, and one without a description still has a name.
  await expect(
    page.locator('[data-item="g2"]').getByRole("link", { name: "Terms" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "View larger: Photo 3" }),
  ).toBeVisible();
  await put([gallery({ enlarge: "no" })]);
  await page.reload();
  await expect(page.getByRole("button", { name: /View larger/ })).toHaveCount(
    0,
  );
});

test("the editor reads a pasted link, refuses other sites, and tests the video", async ({
  page,
}) => {
  await fakeYouTube(page);
  await openEditor(page);
  await button(page, "Add").first().click();
  for (const name of ["Slideshow", "Gallery", "Video section"])
    await button(page, `Add ${name}`).click();
  const frame = page.frameLocator("#preview-frame");
  // Three slides, three photos and a video, all with a place to click.
  await expect(frame.locator('[data-block="slide"]')).toHaveCount(3);
  await expect(
    frame.locator('[data-module="gallery"] [data-part="placeholder"]'),
  ).toHaveCount(3);
  await frame.locator('[data-block="video"]').click();
  const link = settings(page).getByLabel("Link to the video");
  await expect(
    settings(page).getByText("Set the video to Public or Unlisted on YouTube"),
  ).toBeVisible();
  await link.fill("https://vimeo.com/123456789");
  await expect(
    settings(page).getByText("This is not a link to a YouTube video."),
  ).toBeVisible();
  await expect(
    settings(page).getByRole("button", { name: "Test video" }),
  ).toHaveCount(0);
  await link.fill(
    `<iframe width="560" src="https://www.youtube.com/embed/${ID}?si=x&amp;start=90" title="x" allowfullscreen></iframe>`,
  );
  await expect(
    settings(page).getByText(`Video ${ID}, from 1:30`),
  ).toBeVisible();
  await settings(page).getByRole("button", { name: "Test video" }).click();
  await expect(settings(page).locator("iframe")).toHaveAttribute(
    "src",
    new RegExp(`embed/${ID}\\?.*start=90`),
  );
  await saveNow(page);
  const { modules } = await saved("pages/home.json");
  expect(modules.at(-1).props.video[0].props.video).toEqual({
    service: "youtube",
    id: ID,
    start: 90,
  });
  expect(JSON.stringify(modules)).not.toContain("iframe");
});

test("choosing a slide in the editor's list shows it, and nothing moves by itself there", async ({
  page,
}) => {
  const path = `${STORE}/content/pages/home.json`;
  const home = JSON.parse(await readFile(path, "utf8"));
  home.modules.unshift(slideshow({ seconds: 3 }));
  await writeStore(path, JSON.stringify(home));
  await openEditor(page);
  await page.locator('[data-puck-layer-tree-id="show"] button').first().click();
  const seen = () =>
    page
      .frameLocator("#preview-frame")
      .locator('[data-block="slide"]')
      .evaluateAll((slides) =>
        slides
          .filter((own) => Math.abs(own.getBoundingClientRect().left) < 2)
          .map((own) => own.getAttribute("data-item"))
          .join(),
      );
  for (const id of ["three", "two"]) {
    await inList(page, id).click();
    await expect.poll(seen, id).toBe(id);
    await expect(
      settings(page).getByRole("heading", { name: "Slide settings" }),
    ).toBeVisible();
  }
  await page.waitForTimeout(4000);
  expect(await seen()).toBe("two");
});
