import { expect, test } from "vitest";
import { contentOf, starter } from "@/tests/helpers/content";
import { firstOf, pageMetadata, plainLine } from "./page-metadata";
import { buildStoreData } from "./store-data";

const everywhere = { desktop: true, tablet: true, mobile: true };
const nowhere = { desktop: false, tablet: false, mobile: false };
const photo = (src: string) => ({ src, width: 10, height: 10, alt: {}, decorative: true });

test("formatted text becomes one line, cut between words", () => {
  expect(plainLine("<p>Salt &amp; butter</p><p>A&nbsp;tin</p>")).toBe("Salt & butter A tin");
  expect(plainLine("one two three", 9)).toBe("one two…");
  expect(plainLine("x".repeat(20), 9)).toHaveLength(9);
});

test("the first text and photo skip what nobody sees", () => {
  const band = (id: string, visibility: object, text: string) => ({ type: "ImageWithText", props: { id, visibility, image: photo(`/images/${id}.svg`), blocks: [{ type: "Text", props: { id: `${id}-text`, visibility: everywhere, text: { en: text } } }] } });
  const modules = [band("hidden", nowhere, "<p>Hidden</p>"), band("shown", everywhere, "<p>Shown</p>")] as Parameters<typeof firstOf>[0];
  expect(firstOf(modules)).toMatchObject({ text: { en: "<p>Shown</p>" }, image: { src: "/images/shown.svg" } });
});

test("what the owner left empty comes from the page, then the store", async () => {
  const content = contentOf((await starter()).files);
  const store = buildStoreData(content, { locale: "fr" });
  const none = { title: {}, description: {}, image: null };
  const page = { content, store, path: "about", name: { en: "About", fr: "À propos" } };
  const full = `À propos | ${store.site.name}`;
  expect(pageMetadata({ ...page, seo: none, description: [] })).toMatchObject({ title: full, description: full, alternates: { canonical: "/fr/about", languages: { en: "/en/about", fr: "/fr/about", "x-default": "/en/about" } } });
  const own = pageMetadata({ ...page, seo: { title: { fr: "Nous" }, description: { fr: "Texte" }, image: photo("/images/own.svg") }, description: [{ fr: "<p>Autre</p>" }], image: photo("/images/first.svg") });
  expect(own).toMatchObject({ title: `Nous | ${store.site.name}`, description: "Texte", openGraph: { images: [{ url: "/images/own.svg" }] } });
  expect(pageMetadata({ ...page, seo: none, description: [{ fr: "<p>Autre</p>" }], image: photo("/images/first.svg") })).toMatchObject({ description: "Autre", openGraph: { images: [{ url: "/images/first.svg" }] } });
});
