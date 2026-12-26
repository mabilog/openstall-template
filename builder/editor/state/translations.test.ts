import { expect, test } from "vitest";
import { contentOf, starter } from "@/tests/helpers/content";
import type { Content } from "@/builder/content/schemas";
import { definitionsIn, textIn } from "../messages/use-editor-text";
import { missingIn, missingTranslations } from "./translations";

/** The sample store, never the owner's own content: an ordinary edit there must not break the tests. */
const sample = async () => structuredClone(contentOf((await starter()).files));

const missing = (content: Content) => missingTranslations(content, ["en", "fr"], textIn("en"), definitionsIn("en"));

test("a text is missing when another language has one and a shown language does not", () => {
  expect(missingIn({ en: "Hi" }, ["en", "fr"])).toEqual(["fr"]);
  expect(missingIn({ en: "Hi", fr: "   " }, ["en", "fr"])).toEqual(["fr"]);
  expect(missingIn({ en: "Hi", fr: "Salut" }, ["en", "fr"])).toEqual([]);
  // Whichever language is the default, a text that exists only in the other one is missing.
  expect(missingIn({ fr: "Salut" }, ["en", "fr"])).toEqual(["en"]);
  // An emptied formatted text holds a paragraph and no words.
  expect(missingIn({ en: "<p>Hi</p>", fr: "<p></p>" }, ["en", "fr"])).toEqual(["fr"]);
  // Nothing to translate, and a language that is switched off.
  expect(missingIn({ en: "", fr: "" }, ["en", "fr"])).toEqual([]);
  expect(missingIn({ en: "Hi" }, ["en"])).toEqual([]);
});

test("the sample store has every text in French, so nothing is listed", async () => {
  expect(missing(await sample())).toEqual([]);
});

test("a French text removed from a page is listed with its place and page", async () => {
  const content = await sample();
  const blocks = content.pages.home!.modules[0]!.props.blocks as { props: { text: { fr?: string } } }[];
  blocks[0]!.props.text.fr = "";
  expect(missing(content)).toEqual([{ language: "fr", pageId: "home", place: "Home · Heading · Text" }]);
});

test("photo descriptions, submenus and product details are looked through too", async () => {
  const content = await sample();
  const photo = { src: "/images/a.webp", alt: { en: "A cookie" }, decorative: false, width: 1, height: 1 };
  content.pages.home!.modules[0]!.props.image = photo;
  content.pages.terms!.seo.image = { ...photo, decorative: true };
  const link = { kind: "page" as const, pageId: "home" };
  content.site.menus = [{ id: "main", name: "Main", links: [{ id: "a", label: { en: "A", fr: "A" }, link, children: [{ id: "b", label: { en: "B" }, link }] }] }];
  content.collections = [{ id: "all", slug: "all", title: { en: "All", fr: "Tout" }, description: {}, image: null, productIds: [], seo: { title: { en: "All cookies" }, description: {}, image: null } }];
  expect(missing(content).map(({ place }) => place)).toEqual([
    "Home · Hero · Photo · Photo description",
    "Menu · Label",
    "Collections · All · In search results · Title",
  ]);
});

test("the fixed store text is checked key by key", async () => {
  const content = await sample();
  // Emptied, it shows the original again, so nothing is missing.
  content.text.fr["header.menu"] = "";
  content.text.en["own.text"] = "Ours";
  expect(missing(content)).toEqual([{ language: "fr", place: "Store text · own.text", pageId: null }]);
});
