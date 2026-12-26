import { beforeAll, describe, expect, test } from "vitest";
import { contentOf, edit, everywhere, heading, HOME, starter, type Json } from "@/tests/helpers/content";
import { checkContent } from "./check";
import { fileKind, pagePath, serialize, TEMPLATE_PAGES } from "./files";
import { cleanHtml } from "./html";
import { migrate, NewerFormatError } from "./migrations";
import { normalizeFile, parseContent, parseFile, type Files } from "./parse";
import { fromPuck, onlyKnown, pageAt, toPuck } from "./puck-data";

let files: Files;
let images: string[];
beforeAll(async () => ({ files, images } = await starter()));

const problemsOf = (changed: Files) => checkContent(contentOf(changed), images);

test("the starter content is valid and already in its stored form", () => {
  expect(problemsOf(files)).toEqual([]);
  for (const [path, text] of Object.entries(files)) expect(normalizeFile(path, text)).toEqual({ text, problems: [] });
});

test("a page to Puck and back is byte for byte the same", () => {
  const { pages, layout } = contentOf(files);
  for (const page of Object.values(pages)) {
    const back = fromPuck(toPuck(page, layout), page.id);
    expect(serialize(back.page)).toBe(files[`content/pages/${page.id}.json`]);
    expect(serialize(back.layout)).toBe(files["content/layout.json"]);
  }
  const hidden = { ...pages.home!, hidden: true as const };
  expect(fromPuck(toPuck(hidden, layout), "home").page).toEqual(hidden);
  expect(() => fromPuck({ ...toPuck(pages.home!, layout), content: [heading("x")] }, "home")).toThrow(/bug/);
});

test("a template opens like a page, and goes back to its own file", () => {
  const content = contentOf(files);
  for (const id of TEMPLATE_PAGES) {
    const back = fromPuck(toPuck(pageAt(content, id)!, content.layout), id);
    expect(serialize(back.page)).toBe(files[pagePath(id)]);
  }
  expect([pageAt(content, "home")?.id, pageAt(content, "template:other"), pageAt(content, "gone")]).toEqual(["home", undefined, undefined]);
});

test("an older template gets the module it needs, and keeps what it had", () => {
  const path = pagePath("template:product");
  const own = { type: "Hero", props: { id: "Hero-own", visibility: everywhere } };
  const old = (modules: unknown[]) => normalizeFile(path, JSON.stringify({ schemaVersion: 1, id: "product", modules }));
  expect(old([])).toEqual({ text: files[path], problems: [] });
  expect(JSON.parse(old([own]).text).modules.map(({ type }: Json) => type)).toEqual(["ProductDetails", "ProductReviews", "RelatedProducts", "Hero"]);
  // "Not found" stayed empty for one version longer.
  const notFound = pagePath("template:not-found");
  expect(normalizeFile(notFound, JSON.stringify({ schemaVersion: 2, id: "not-found", modules: [] }))).toEqual({ text: files[notFound], problems: [] });
  expect(problemsOf(edit(files, path, (template) => template.modules.shift()))).toMatchObject([{ level: "error", path, message: expect.stringContaining("exactly one Product details") }]);
  expect(problemsOf(edit(files, HOME, (page) => page.modules.push(JSON.parse(files[path]!).modules[1])))).toEqual(expect.arrayContaining([expect.objectContaining({ level: "error", message: expect.stringContaining("belongs only in") })]));
});

test("mistakes name the file and the place", () => {
  const broken = (change: (json: Json) => void) => parseContent(edit(files, HOME, change)).problems;
  expect(broken((page) => delete page.title)).toMatchObject([{ path: HOME, message: expect.stringMatching(/^title/) }]);
  expect(broken((page) => (page.slug = 4))).toMatchObject([{ path: HOME, message: expect.stringMatching(/^slug/) }]);
  expect(broken((page) => (page.schemaVersion = 99))).toMatchObject([{ message: expect.stringContaining("format 99") }]);
  expect(parseContent(edit(files, HOME, (page) => (page.schemaVersion = 99))).newer).toBe(true);
  // Inside a slot, and in a block's shared settings
  expect(broken((page) => (page.modules[0].props.blocks[0].props.visibility.mobile = "no"))).toMatchObject([
    { path: HOME, message: expect.stringContaining("Heading-hero > props.visibility.mobile") },
  ]);
  expect(broken((page) => (page.modules[0].props.blocks = "gone"))).toHaveLength(1);
  const { "content/site.json": _site, ...without } = files;
  expect(parseContent(without).problems).toMatchObject([{ path: "content/site.json" }]);
});

test("migrations run in order and a newer format is refused", () => {
  const list = { site: [(file: Json) => ({ ...file, two: true }), (file: Json) => ({ ...file, three: file.two })] };
  expect(migrate("site", { schemaVersion: 1 }, list)).toEqual({ schemaVersion: 3, two: true, three: true });
  expect(migrate("site", { schemaVersion: 2 }, list)).toEqual({ schemaVersion: 3, three: undefined });
  expect(() => migrate("site", { schemaVersion: 4 }, list)).toThrow(NewerFormatError);
  expect(() => migrate("site", {}, list)).toThrow("schemaVersion");
});

test("an older header and footer get their logo, menus and cart link as blocks, and keep the rest", () => {
  const block = (type: string, id: string) => ({ type, props: { id, visibility: everywhere } });
  const old = {
    schemaVersion: 1,
    before: [{ type: "Header", props: { id: "h", visibility: everywhere, css: "color: red;", blocks: [block("LanguageSwitcher", "l"), block("Search", "s"), block("CountrySwitcher", "c")] } }],
    after: [{ type: "Footer", props: { id: "f", visibility: everywhere, smallPrint: { en: "Hi" } } }],
  };
  const { value, problems } = parseFile("content/layout.json", JSON.stringify(old));
  expect(problems).toEqual([]);
  const { schemaVersion, before, after } = value as Json;
  const ids = (items: Json[]) => items.map(({ props }) => props.id);
  const { logo, panel, blocks, css } = before[0].props;
  expect([schemaVersion, css, ids(logo), ids(panel), ids(blocks)]).toEqual([2, "color: red;", ["Logo-header"], ["Menu-header", "l", "c"], ["s", "CartLink-header"]]);
  expect(after[0].props).toMatchObject({ smallPrint: { en: "Hi" }, blocks: [{ type: "Menu", props: { menu: "footer", look: "list" } }] });
});

test("an unknown item keeps its data and is left out of the store", () => {
  const mystery = { type: "Mystery", props: { id: "Mystery-1", visibility: everywhere, own: { deep: [1] }, inside: [heading("Heading-in")] } };
  const changed = edit(files, HOME, (page) => page.modules.push(mystery));
  expect(problemsOf(changed)).toMatchObject([{ level: "warning", message: expect.stringContaining("Mystery") }]);
  const page = contentOf(changed).pages.home!;
  expect(page.modules.at(-1)).toEqual(mystery);
  expect(onlyKnown(page.modules, (type) => type !== "Mystery")).toHaveLength(2);
  // Its blocks still count: an ID used there cannot be used again
  const twice = edit(changed, HOME, (home) => home.modules[0].props.blocks.push(heading("Heading-in")));
  expect(problemsOf(twice)).toContainEqual(expect.objectContaining({ level: "error", message: expect.stringContaining("Heading-in") }));
});

test("formatted text keeps only the allowed tags and addresses", () => {
  const dirty = `<p onclick="x()">Hi <strong>you</strong><script>alert(1)</script></p><h1>no</h1><a href="javascript:alert(1)">a</a><a href="https://x.test" target="_blank">b</a><a href="//x.test">c</a>`;
  expect(cleanHtml(dirty)).toBe(`<p>Hi <strong>you</strong></p>no<a>a</a><a href="https://x.test">b</a><a>c</a>`);
  const text = serialize({ ...JSON.parse(files[HOME]!), modules: [{ type: "Hero", props: { id: "h", visibility: everywhere, blocks: [{ type: "Text", props: { id: "t", visibility: everywhere, text: { fr: dirty } } }] } }] });
  expect(normalizeFile(HOME, text).text).not.toContain("<script");
});

test("only known file names are content", () => {
  for (const path of ["content/other.json", "content/pages/../site.json", "content/pages/a.b.json", "content/templates/x.json", "constructor", "/content/site.json"]) expect(fileKind(path)).toBeNull();
  expect(fileKind("content/pages/about-us.json")).toBe("page");
  expect(parseFile("content/other.json", "{}").problems).toHaveLength(1);
});

const product = (change: Json = {}) => ({
  id: "chip", slug: "chip", status: "active", publishedAt: null, name: { en: "Chip" }, summary: {}, description: {}, photos: [],
  options: [{ id: "size", name: { en: "Box" }, values: [{ id: "six", label: { en: "6" } }, { id: "twelve", label: { en: "12" } }] }],
  variants: [
    { id: "a", choice: { size: "six" }, sku: "", available: true, price: { CAD: 1800, USD: 1400 }, compareAt: { CAD: null, USD: null } },
    { id: "b", choice: { size: "twelve" }, sku: "", available: true, price: { CAD: 3200, USD: null }, compareAt: { CAD: 4000, USD: null } },
  ],
  details: [], badge: null, seo: { title: {}, description: {}, image: null }, ...change,
});
const review = (id: string, productId: string) => ({ id, productId, rating: 5, name: "Test", text: "Long enough text", language: "en", photos: [], createdAt: "2026-12-23" });
const photo = { src: "/images/none.webp", alt: {}, decorative: true, width: 1, height: 1 };

describe("rules across files", () => {
  const withShop = () => ({
    ...edit(files, "content/products.json", (file) => file.products.unshift(product())),
    "content/reviews.json": serialize({ schemaVersion: 1, reviews: [review("r1", "chip")] }),
  });
  const PRODUCTS = "content/products.json";
  const SITE = "content/site.json";
  const cases: [name: string, level: "error" | "warning", path: string, change: (json: Json) => void, message: RegExp][] = [
    ["an item ID used twice", "error", HOME, (page) => page.modules[0].props.blocks.push(heading("Text-hero")), /Text-hero" is used twice/],
    ["a page address used twice", "error", "content/pages/terms.json", (page) => (page.slug = "privacy"), /page address "privacy"/],
    ["a reserved page address", "error", "content/pages/terms.json", (page) => (page.slug = "cart"), /reserved/],
    ["a page whose ID is not its file name", "error", "content/pages/terms.json", (page) => (page.id = "other"), /not its file name/],
    ["a home page with an address", "error", HOME, (page) => (page.slug = "home"), /only Home/],
    ["a product address used twice", "error", PRODUCTS, (file) => file.products.push(product({ id: "other" })), /product address/],
    ["no header", "error", "content/layout.json", (file) => (file.before = []), /exactly one Header, and has 0/],
    ["two footers", "error", "content/layout.json", (file) => file.after.push({ type: "Footer", props: { id: "f2", visibility: everywhere } }), /exactly one Footer, and has 2/],
    ["a redirect from a real page", "error", SITE, (site) => site.redirects.push({ from: "terms", to: { kind: "page", pageId: "home" } }), /hides a real page/],
    ["a redirect from the cart", "error", SITE, (site) => site.redirects.push({ from: "cart", to: { kind: "page", pageId: "home" } }), /uses itself/],
    ["a redirect used twice", "error", SITE, (site) => site.redirects.push(...[1, 2].map(() => ({ from: "old", to: { kind: "page", pageId: "home" } }))), /redirect from "old" is used twice/],
    ["a link to nothing", "warning", HOME, (page) => (page.modules[0].props.blocks[2].props.link = { kind: "page", pageId: "gone" }), /no longer exists/],
    ["a menu link to nothing", "warning", SITE, (site) => (site.menus[0].links[0].link = { kind: "product", productId: "gone" }), /the menu "Main"/],
    ["a collection of nothing", "warning", "content/collections.json", (file) => file.collections.push({ id: "c", slug: "c", title: {}, description: {}, image: null, productIds: ["gone"], seo: { title: {}, description: {}, image: null } }), /missing product "gone"/],
    ["a module inside a module", "error", HOME, (page) => page.modules[0].props.blocks.push({ type: "Hero", props: { id: "in", visibility: everywhere } }), /a Hero cannot go in Hero/],
    ["a block on its own", "error", HOME, (page) => page.modules.push(heading("alone")), /cannot stand on its own/],
    ["a deleted menu", "warning", "content/layout.json", (file) => (file.after[0].props.blocks[0].props.menu = "gone"), /Menu \(Menu-footer\) shows a menu that no longer exists/],
    ["a header among the modules", "error", HOME, (page) => page.modules.push({ type: "Header", props: { id: "h2", visibility: everywhere } }), /Header cannot go here/],
    ["locks on a block", "error", HOME, (page) => (page.modules[0].props.blocks[0].props.locks = { position: true }), /only modules can have locks/],
    ["a variant that matches no option", "error", PRODUCTS, (file) => (file.products[0].variants[0].choice = { size: "ten" }), /does not match the options/],
    ["two variants with one choice", "error", PRODUCTS, (file) => (file.products[0].variants[1].choice = { size: "six" }), /same choice/],
    ["a compare-at price below the price", "warning", PRODUCTS, (file) => (file.products[0].variants[1].compareAt.CAD = 3200), /not higher/],
    ["a review ID used twice", "error", "content/reviews.json", (file) => file.reviews.push(review("r1", "chip")), /review ID "r1"/],
    ["a review of nothing", "warning", "content/reviews.json", (file) => file.reviews.push(review("r2", "gone")), /missing product/],
    ["a photo that is not there", "error", HOME, (page) => (page.modules[0].props.image = photo), /none\.webp does not exist/],
  ];
  test("pass on good content", () => expect(problemsOf(withShop())).toEqual([]));
  test.each(cases)("report %s", (_name, level, path, change, message) => {
    expect(problemsOf(edit(withShop(), path, change))).toEqual(expect.arrayContaining([expect.objectContaining({ level, message: expect.stringMatching(message) })]));
  });
});
