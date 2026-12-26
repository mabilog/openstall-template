import { beforeAll, expect, test } from "vitest";
import { contentOf, edit, heading, HOME, starter, type Json } from "@/tests/helpers/content";
import { moduleDefinitions } from "@/builder/store/definitions";
import { withRedirects } from "@/builder/editor/state/redirects";
import { checkContent } from "./check";
import { addableTo, listChanges, newItem, pasteAfter, readCopied, slugFrom } from "./edit";
import { findLockViolations } from "./locks";
import type { Files } from "./parse";
import { toPuck, type RootProps } from "./puck-data";
import type { Item } from "./schemas";
import { walkItems } from "./walk";

let files: Files;
let images: string[];
beforeAll(async () => void ({ files, images } = await starter()));

const rootOf = (all: Files): RootProps => {
  const { pages, layout } = contentOf(all);
  return { ...pages.home!, before: layout.before, after: layout.after };
};
const idsOf = (root: RootProps) => {
  const ids: string[] = [];
  walkItems([...root.before, ...root.modules, ...root.after], (item) => void ids.push(item.props.id));
  return ids;
};

test("ten pastes keep every ID apart, and keep text, style, CSS and switches", () => {
  let root = rootOf(files);
  const css = "color: red;";
  const visibility = { desktop: true, tablet: false, mobile: true };
  const hero: Item = { ...root.modules[0]!, props: { ...root.modules[0]!.props, css, visibility, locks: { position: true as const }, style: { scheme: "dark" as const, border: true } } };
  for (let count = 0; count < 10; count++) {
    const result = pasteAfter(root, hero, "Heading-hero");
    if ("refused" in result) throw new Error("refused");
    root = result.root;
  }
  expect(new Set(idsOf(root)).size).toBe(idsOf(root).length);
  expect(root.modules).toHaveLength(12);
  const copy = root.modules[1]!;
  expect(copy.props).toMatchObject({ css, visibility, style: hero.props.style });
  expect(copy.props.locks).toBeUndefined();
  expect((copy.props.blocks as Item[])[0]!.props.text).toEqual((hero.props.blocks as Item[])[0]!.props.text);
  (copy.props.blocks as Item[])[0]!.props.text = { en: "Changed" };
  expect((hero.props.blocks as Item[])[0]!.props.text).not.toEqual({ en: "Changed" });
});

test("a paste goes after the selected item, or says why not", () => {
  const root = rootOf(files);
  const after = pasteAfter(root, heading("x"), "Heading-hero");
  expect("root" in after && (after.root.modules[0]!.props.blocks as Item[]).map(({ type }) => type)).toEqual(["Heading", "Heading", "Text", "Button"]);
  expect(pasteAfter(root, heading("x"), "Header-store")).toEqual({ refused: "block", type: "Heading", into: "Header" });
  expect(pasteAfter(root, heading("x"), null)).toMatchObject({ refused: "module" });
  expect(pasteAfter(root, root.before[0]!, null)).toMatchObject({ refused: "single" });
});

test("an announcement bar goes above the header, or after the one that is selected", () => {
  const typesAbove = (result: ReturnType<typeof pasteAfter>) => ("root" in result ? result.root.before.map(({ type }) => type) : result);
  const first = pasteAfter(rootOf(files), newItem("AnnouncementBar"), "Hero-home");
  expect(typesAbove(first)).toEqual(["AnnouncementBar", "Header"]);
  if (!("root" in first)) throw new Error("refused");
  expect(first.root.modules).toHaveLength(2);
  expect(typesAbove(pasteAfter(first.root, newItem("AnnouncementBar"), "Header-store"))).toEqual(["AnnouncementBar", "Header", "AnnouncementBar"]);
});

test("copied data is not trusted", () => {
  expect(readCopied(JSON.stringify(heading("ok")))).toMatchObject({ type: "Heading" });
  for (const bad of [null, "{", "{}", JSON.stringify({ type: "Mystery", props: heading("a").props }), JSON.stringify(heading("no spaces allowed"))]) expect(readCopied(bad)).toBeNull();
});

test("addresses come from names", () => {
  expect(slugFrom("  Notre équipe & Cie ")).toBe("notre-equipe-cie");
});

test("a template takes its own modules and blocks, and other pages do not", () => {
  const path = "content/templates/product.json";
  const everywhere = ["Hero", "ImageWithText", "RichText", "Multicolumn", "Faq", "Testimonials", "Slideshow", "Gallery", "VideoSection", "CustomSection", "FeaturedProducts", "CollectionList", "AnnouncementBar"];
  const elsewhere = ["Header", "Footer", "ProductDetails", "ProductReviews", "RelatedProducts", "CollectionGrid", "Cart", "SearchResults", "NotFoundMessage"];
  const blocks = ["Heading", "Text", "Button", "Image", "Icon", "Divider", "Spacer", "ShippingRates", "Question", "Testimonial", "Slide", "Video", "CollectionCard", "Logo", "Menu", "Search", "LanguageSwitcher", "CountrySwitcher", "CartLink", "SocialLinks"];
  const productBlocks = ["ProductImages", "ProductTitle", "ProductRating", "ProductPrice", "OptionPicker", "Quantity", "AddToCart", "ProductDescription", "ExtraDetails", "ProductSku"];
  // A module that a developer added to this store must not break the test.
  const shipped = (names: string[]) => names.filter((name) => [...everywhere, ...elsewhere, ...blocks, ...productBlocks].includes(name));
  expect(shipped(addableTo(path).modules)).toEqual([...everywhere.slice(0, -1), "ProductReviews", "RelatedProducts", "AnnouncementBar"]);
  expect(addableTo(path).blocks).toContain("ProductPrice");
  expect(shipped(addableTo(HOME).modules)).toEqual(everywhere);
  expect(shipped(addableTo(HOME).blocks)).toEqual(blocks);
  const { templates, layout } = contentOf(files);
  const [details, , related] = templates.product!.modules;
  const root = toPuck(templates.product!, layout).root.props as unknown as RootProps;
  expect(pasteAfter(root, related!, null, path)).toHaveProperty("id");
  expect(pasteAfter(root, related!, null, HOME)).toMatchObject({ refused: "single" });
  expect(pasteAfter(root, details!, null, path)).toMatchObject({ refused: "single" });
});

test("a changed address leaves a redirect, without loops", () => {
  const TERMS = "content/pages/terms.json";
  const redirects = (all: Files) => contentOf(all).site.redirects;
  const move = (all: Files, slug: string) => withRedirects(all, edit(all, TERMS, (page) => (page.slug = slug)));
  const one = move(files, "rules");
  expect(redirects(one)).toEqual([{ from: "terms", to: { kind: "page", pageId: "terms" } }]);
  const two = move(one, "conditions");
  expect(redirects(two).map(({ from }) => from)).toEqual(["terms", "rules"]);
  expect(redirects(move(two, "terms")).map(({ from }) => from)).toEqual(["rules", "conditions"]);
  expect(checkContent(contentOf(two), images)).toEqual([]);
  // A new page on an old address takes it over, and a deleted page takes its redirects along
  const about = { ...JSON.parse(files[TERMS]!), id: "about", slug: "terms", modules: [] };
  const taken = withRedirects(two, { ...two, "content/pages/about.json": JSON.stringify(about) });
  expect(redirects(taken).map(({ from }) => from)).toEqual(["rules"]);
  const moved = withRedirects(taken, edit(taken, "content/pages/about.json", (page) => (page.slug = "about")));
  const { "content/pages/about.json": _gone, ...without } = moved;
  expect(redirects(moved).map(({ from }) => from)).toContain("terms");
  expect(redirects(withRedirects(moved, without)).map(({ from }) => from)).toEqual(["rules"]);
});

test("changes are listed for people", () => {
  const { "content/pages/terms.json": _terms, ...after } = edit(files, HOME, (page) => (page.title.en = "Start"));
  expect(listChanges(files, after, (path) => path).map(({ kind, path }) => [kind, path])).toEqual([["changed", HOME], ["removed", "content/pages/terms.json"]]);
});

test("locks", () => {
  const lock = (locks: Json) => edit(files, HOME, (page) => (page.modules[0].props.locks = locks));
  const broken = (before: Files, change: (json: Json) => void) => findLockViolations(contentOf(before), contentOf(edit(before, HOME, change))).map(({ message }) => message);
  const heroText = (page: Json) => (page.modules[0].props.blocks[0].props.text.en = "New");

  const place = lock({ position: true });
  expect(broken(place, heroText)).toEqual([]);
  expect(broken(place, (page) => page.modules.unshift({ ...page.modules[1], props: { ...page.modules[1].props, id: "new", column1: [], column2: [], column3: [] } }))).toEqual([]);
  expect(broken(place, (page) => page.modules.shift())).toEqual([expect.stringContaining("place")]);
  expect(broken(place, (page) => (page.modules[0].props.visibility.mobile = false))).toEqual([expect.stringContaining("hidden")]);
  expect(broken(place, (page) => (page.modules[0].props.css = "display: none"))).toEqual([expect.stringContaining("CSS")]);
  expect(broken(place, (page) => delete page.modules[0].props.locks)).toEqual([expect.stringContaining("only a developer")]);
  expect(broken(files, (page) => (page.modules[0].props.locks = { settings: true }))).toEqual([expect.stringContaining("only a developer")]);

  const { [HOME]: _home, ...noPage } = edit(files, "content/pages/terms.json", (page) => (page.modules[0].props.locks = { position: true }));
  const withPage: Files = { ...noPage, [HOME]: files[HOME]! };
  const { "content/pages/terms.json": _terms, ...deleted } = withPage;
  expect(() => contentOf(deleted)).toThrow(); // a fixed page; an ordinary one is caught by the lock:
  expect(findLockViolations(contentOf(withPage), { ...contentOf(withPage), pages: {} })).toHaveLength(1);

  expect(broken(lock({ settings: true }), heroText)).toEqual([expect.stringContaining("blocks")]);
  expect(broken(lock({ settings: true }), (page) => page.modules.reverse())).toEqual([]);
  const some = lock({ settings: ["image"] });
  expect(broken(some, heroText)).toEqual([]);
  expect(broken(some, (page) => (page.modules[0].props.image = null))).toEqual([expect.stringContaining("image")]);

  const both = edit(place, HOME, (page) => (page.modules[1].props.locks = { position: true }));
  expect(broken(both, (page) => page.modules.reverse())).toEqual([expect.stringContaining("order")]);
});

test("every module starts with blocks it takes, each with an ID of its own", () => {
  for (const type of addableTo("content/templates/product.json").modules) {
    const result = pasteAfter(rootOf(files), newItem(type), null, "content/templates/product.json");
    if (!("root" in result)) throw new Error(`${type} was refused`);
    const { before, modules, after: _after, ...page } = { ...result.root };
    const all = edit(files, HOME, (file) => Object.assign(file, { ...page, modules }));
    expect(new Set(idsOf(result.root)).size, type).toBe(idsOf(result.root).length);
    expect(before.length + modules.length, type).toBe(4);
    const { template } = moduleDefinitions[type]!;
    if (!template) expect(checkContent(contentOf(all), images).filter(({ level }) => level === "error"), type).toEqual([]);
  }
});
