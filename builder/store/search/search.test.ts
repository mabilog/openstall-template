import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { parseContent } from "@/builder/content/parse";
import { readContentFiles } from "@/builder/content/read";
import type { Locale } from "@/builder/content/schemas";
import { product, variant } from "@/tests/helpers/products";
import { buildStoreData } from "../store-data";
import { searchDocuments } from "./documents";
import { makeSearch } from "./engine";
import { Marked } from "./words";

const content = parseContent((await readContentFiles("tests/sample-store")).files).content!;
const documents = (locale: Locale, products = content.products) => {
  const changed = { ...content, products };
  return searchDocuments(changed, buildStoreData(changed, { locale }));
};
const ids = (locale: Locale, query: string, products = content.products) => makeSearch(documents(locale, products))(query).map(({ id }) => id);
const maple = product("maple", [variant("maple-1", 1800, 1400)], { name: { en: "Maple", fr: "Biscuit à l’érable" }, summary: { en: "Dark syrup" } });

test("finds the start of a word, a mistyped word, and words with accents or an apostrophe", () => {
  expect(ids("en", "choc")[0]).toBe("product:chocolate-chip");
  expect(ids("fr", "chocolat")[0]).toBe("product:chocolate-chip");
  expect(ids("en", "gingr snap")[0]).toBe("product:ginger-snap");
  expect(ids("fr", "erable", [...content.products, maple])[0]).toBe("product:maple");
  expect(ids("fr", "ERABLE", [...content.products, maple])[0]).toBe("product:maple");
  expect(ids("fr", "avoine")[0]).toBe("product:oat-and-raisin");
  expect(ids("fr", "coeur")[0]).toBe("product:chocolate-chip");
  // Four letters are too few to guess.
  expect(ids("en", "snsp")).toEqual([]);
});

test("finds by SKU, option and collection, and by the text of a page", () => {
  expect(ids("en", "CHOC-12")[0]).toBe("product:chocolate-chip");
  expect(ids("en", "box of 12")).toContain("product:ginger-snap");
  expect(ids("en", "all cookies")[0]).toBe("collection:cookies");
  expect(ids("en", "shipping")[0]).toBe("page:shipping");
});

test("with several words, results with all of them come first", () => {
  const list = [product("a", [variant("a", 1, 1)], { name: { en: "Ginger ginger ginger" } }), product("b", [variant("b", 1, 1)], { name: { en: "Plain" }, description: { en: "<p>ginger with salt</p>" } })];
  expect(ids("en", "ginger salt", list).filter((id) => id.startsWith("product:"))).toEqual(["product:b", "product:a"]);
});

test("a draft is left out, an untranslated text is in the default language, and no field holds HTML", () => {
  const draft = { ...maple, status: "draft" as const };
  expect(JSON.stringify(documents("en", [...content.products, draft]))).not.toContain("Maple");
  expect(documents("fr", [maple])[0]).toMatchObject({ summary: "Dark syrup" });
  const all = JSON.stringify(documents("en"));
  expect(all).not.toMatch(/<\w|&amp;|"template/);
  expect(all.length).toBeLessThan(50_000);
  expect(documents("en").every(({ id, name }) => id && name)).toBe(true);
});

test("a search among 200 products is quick", () => {
  const words = JSON.stringify(documents("en")).match(/[a-z]{4,}/gi)!;
  const text = (from: number, count: number) => Array.from({ length: count }, (_, index) => words[(from * 7 + index * 13) % words.length]).join(" ");
  const many = Array.from({ length: 200 }, (_, index) => product(`p${index}`, [variant(`v${index}`, 100, 100)], { name: { en: text(index, 3) }, summary: { en: text(index + 1, 12) }, description: { en: `<p>${text(index + 2, 80)}</p>` } }));
  const search = makeSearch(documents("en", many));
  const times = ["choc", "gingr snap", "butter dough with dark", "c", "chocolate"].flatMap((query) =>
    Array.from({ length: 9 }, () => {
      const start = performance.now();
      search(query);
      return performance.now() - start;
    }),
  ).sort((a, b) => a - b);
  // A slow phone takes about six times as long as this computer, and may use 50 ms.
  expect(times[Math.floor(times.length / 2)]).toBeLessThan(50 / 6);
});

test("marks whole words with elements, and what was typed stays text", () => {
  const html = (text: string, query: string) => renderToStaticMarkup(Marked({ text, words: [query] }) as never);
  expect(html("Biscuit à l’Érable <b>", "erable")).toBe("Biscuit à l’<mark>Érable</mark> &lt;b&gt;");
});
