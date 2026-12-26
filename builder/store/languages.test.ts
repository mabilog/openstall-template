import { expect, test } from "vitest";
import { definitions } from "./definitions";
import { localizedText } from "./item-definition";
import { textLanguage } from "./render-config";
import { addressIn, hrefFor, isCurrent, localize, otherLanguageHref, type StoreData } from "./store-data";

const store = (locale: "en" | "fr", extra: Partial<StoreData> = {}) =>
  ({
    locale,
    defaultLocale: "en",
    pages: [{ id: "shipping", slug: "shipping", title: { en: "Shipping" } }],
    products: [],
    collections: [],
    current: {},
    ...extra,
  }) as unknown as StoreData;

test("every address names its language, and the home page is just the language", () => {
  expect(addressIn("fr")).toBe("/fr");
  expect(addressIn("fr", "shipping")).toBe("/fr/shipping");
  expect(hrefFor(store("fr"), { kind: "page", pageId: "shipping" })).toBe("/fr/shipping");
  expect(hrefFor(store("fr"), { kind: "cart" })).toBe("/fr/cart");
  expect(hrefFor(store("en"), { kind: "url", url: "https://example.test/" })).toBe("https://example.test/");
  expect(hrefFor(store("en"), { kind: "page", pageId: "gone" })).toBeNull();
});

test("the language switcher keeps the shopper on the same page", () => {
  const onShipping = store("en", { current: { pageId: "shipping" } });
  expect(otherLanguageHref(onShipping, "fr")).toBe("/fr/shipping");
  expect(otherLanguageHref(store("en", { current: {} }), "fr")).toBe("/fr");
});

test("a menu knows the page the visitor is on", () => {
  const collections = [{ id: "c", slug: "cookies" }] as unknown as StoreData["collections"];
  const shipping = { kind: "page", pageId: "shipping" } as const;
  expect(isCurrent(store("fr", { current: { pageId: "shipping" } }), shipping)).toBe(true);
  expect(isCurrent(store("en", { current: { path: "cart" } }), { kind: "cart" })).toBe(true);
  expect(isCurrent(store("en", { current: { path: "cart" } }), shipping)).toBe(false);
  expect(isCurrent(store("en", { collections, current: { collectionId: "c", page: 2 } }), { kind: "collection", collectionId: "c" })).toBe(true);
  // An address that is no page is not the home page.
  expect(isCurrent(store("en", { pages: [{ id: "home", slug: "", title: {} }], current: {} }), { kind: "page", pageId: "home" })).toBe(false);
});

test("an item whose text is not translated says it is in the default language", () => {
  const heading = definitions.Heading!;
  const translated = { text: { en: "Hi", fr: "Salut" }, level: "h2" };
  const untranslated = { text: { en: "Hi", fr: "" }, level: "h2" };
  expect(textLanguage(heading, translated, { locale: "fr", defaultLocale: "en" })).toBe("fr");
  expect(textLanguage(heading, untranslated, { locale: "fr", defaultLocale: "en" })).toBe("en");
  expect(textLanguage(heading, untranslated, { locale: "en", defaultLocale: "en" })).toBe("en");
  // Written in English only, in a store whose default is French: shown in English, never blank.
  expect(textLanguage(heading, untranslated, { locale: "fr", defaultLocale: "fr" })).toBe("en");
  expect(localize({ locale: "fr", defaultLocale: "fr" }, { en: "Hi" })).toBe("Hi");
  expect(localize({ locale: "fr", defaultLocale: "en" }, { en: "<p>Hi</p>", fr: "<p></p>" })).toBe("<p>Hi</p>");
});

test("a custom module's localized setting is shown in the visitor's language", async () => {
  const { plainSettings } = await import("./render-config");
  const custom = { label: "Promise", component: () => null, content: { line: localizedText({ label: "Line" }) }, defaults: { line: { en: "Free returns", fr: "Retours gratuits" } } } as unknown as Parameters<typeof plainSettings>[0];
  expect(plainSettings(custom, {}, store("fr"))).toEqual({ line: "Retours gratuits" });
  expect(plainSettings(custom, { line: { en: "Free shipping" } }, store("fr"))).toEqual({ line: "Free shipping" });
});
