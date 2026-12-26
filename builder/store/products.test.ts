import { expect, test, vi } from "vitest";
import { product, variant } from "@/tests/helpers/products";
import { contentOf, starter } from "@/tests/helpers/content";
import { pageCount, readGrid } from "./collection";
import { cardSale, findVariant, formatMoney, isBuyable, priceFor, priceRange, productsOf, sortProducts, type SortOrder } from "./products";
import { buildStoreData } from "./store-data";
import { breadcrumbData, productData } from "./structured-data";

const box = { id: "box", name: { en: "Box" }, values: [{ id: "six", label: { en: "6" } }, { id: "twelve", label: { en: "12" } }] };
const cookie = product("cookie", [variant("six", 1800, null, { choice: { box: "six" } }), variant("twelve", 3200, 2500, { choice: { box: "twelve" } })], { options: [box] });

test("the price is null where a variant is not sold", () => {
  const [six, twelve] = cookie.variants;
  expect([priceFor(six!, "CAD"), priceFor(six!, "USD")]).toEqual([1800, null]);
  expect([isBuyable(six!, "CAD"), isBuyable(six!, "USD"), isBuyable({ ...twelve!, available: false }, "CAD")]).toEqual([true, false, false]);
  expect(isBuyable(variant("free", 0, 0), "CAD")).toBe(true);
});

test("the range counts only what can be bought", () => {
  expect(priceRange(cookie, "CAD")).toEqual({ min: 1800, max: 3200 });
  expect(priceRange(cookie, "USD")).toEqual({ min: 2500, max: 2500 });
  expect(priceRange(product("gone", [variant("a", 100, 100, { available: false })]), "CAD")).toBeNull();
  expect(priceRange(product("none", []), "CAD")).toBeNull();
});

test("a variant is found by every option, or by none when there are none", () => {
  expect(findVariant(cookie, { box: "twelve" })?.id).toBe("twelve");
  expect(findVariant(cookie, {})).toBeNull();
  expect(findVariant(cookie, { box: "forty" })).toBeNull();
  expect(findVariant(product("plain", [variant("only", 500, 500)]), {})?.id).toBe("only");
});

test("sorting, in both currencies, with ties, a missing price and an unavailable product", () => {
  const list = [
    product("tie-1", [variant("a", 900, 700)], { publishedAt: "2026-02-01" }),
    product("no-usd", [variant("a", 500, null)], { publishedAt: "2026-03-01" }),
    product("sold-out", [variant("a", 100, 100, { available: false })], { publishedAt: null }),
    product("tie-2", [variant("a", 900, 700)], { publishedAt: "2026-02-01" }),
    // Cheapest when its unavailable box is counted, which it must not be.
    product("dear", [variant("a", 50, 50, { available: false }), variant("b", 2000, 1500)], { publishedAt: "2026-01-01T10:00:00Z" }),
  ];
  const before = structuredClone(list);
  const ids = (order: SortOrder, currency: "CAD" | "USD") => sortProducts(list, order, currency).map(({ id }) => id);
  expect(ids("relevant", "CAD")).toEqual(["tie-1", "no-usd", "sold-out", "tie-2", "dear"]);
  expect(ids("newest", "CAD")).toEqual(["no-usd", "tie-1", "tie-2", "dear", "sold-out"]);
  expect(ids("price-asc", "CAD")).toEqual(["no-usd", "tie-1", "tie-2", "dear", "sold-out"]);
  expect(ids("price-desc", "CAD")).toEqual(["dear", "tie-1", "tie-2", "no-usd", "sold-out"]);
  expect(ids("price-asc", "USD")).toEqual(["tie-1", "tie-2", "dear", "no-usd", "sold-out"]);
  expect(ids("price-desc", "USD")).toEqual(["dear", "tie-1", "tie-2", "no-usd", "sold-out"]);
  expect(sortProducts(list, "relevant", "CAD")).not.toBe(list);
  expect(list).toEqual(before);
});

test("money is written the way each language does", () => {
  expect(formatMoney(1800, "CAD", "en")).toBe("$18.00");
  expect(formatMoney(123456, "USD", "en")).toBe("$1,234.56");
  expect(formatMoney(123456789, "CAD", "fr").replace(/\s/g, " ")).toBe("1 234 567,89 $");
  expect(formatMoney(5, "CAD", "en")).toBe("$0.05");
  expect(formatMoney(1805, "CAD", "fr").replace(/\s/g, " ")).toBe("18,05 $");
});

test("the store sees no drafts, not even through a collection", () => {
  const content = {
    products: [product("shown", []), product("hidden", [], { status: "draft" })],
    collections: [{ id: "all", slug: "all", title: {}, description: {}, image: null, productIds: ["hidden", "deleted", "shown"], seo: { title: {}, description: {}, image: null } }],
  };
  const { products, collections } = productsOf(content);
  expect(products.map(({ id }) => id)).toEqual(["shown"]);
  expect(collections[0]!.productIds).toEqual(["shown"]);
});

test("a card shows the cheapest variant that can be bought, and an earlier price only when it was higher", () => {
  const before = (CAD: number) => ({ compareAt: { CAD, USD: null } });
  const sale = (...variants: Parameters<typeof cardSale>[0]["variants"]) => cardSale({ variants }, "CAD");
  expect(sale(variant("a", 3200, 1), variant("b", 1800, 1, before(2000)))).toEqual({ now: 1800, was: 2000, from: true });
  expect(sale(variant("a", 1800, 1, before(1800)))).toEqual({ now: 1800, was: null, from: false });
  expect(sale(variant("a", 100, 1, { available: false }), variant("b", null, 1))).toBeNull();
  expect(sale(variant("a", 100, 1, { available: false }), variant("b", 300, 1))).toEqual({ now: 300, was: null, from: false });
});

test("the grid's settings decide the number of pages, and unknown ones fall back", () => {
  expect(readGrid({ perPage: 24, order: "newest" })).toEqual({ perPage: 24, order: "newest" });
  expect(readGrid({ perPage: 5, order: "cheapest" })).toEqual({ perPage: 12, order: "relevant" });
  expect(readGrid()).toEqual({ perPage: 12, order: "relevant" });
  expect([0, 12, 13, 30].map((count) => pageCount(count, 12))).toEqual([1, 1, 2, 3]);
});

test("search engines get whole prices in the default currency, and text cannot end the script", async () => {
  const content = contentOf((await starter()).files);
  const odd = product("odd", [variant("a", 1805, 1400), variant("b", null, 900), variant("c", 100000, null, { available: false })], { name: { en: "Odd </script><b>" } });
  const store = buildStoreData(content, { locale: "en", products: [odd] });
  vi.stubEnv("BETTER_AUTH_URL", "https://shop.test");
  const text = productData(store, odd, true);
  const trail = breadcrumbData(store, [{ name: "Odd </script>", path: "products/odd" }]);
  vi.unstubAllEnvs();
  expect(trail).not.toContain("<");
  expect(JSON.parse(trail).itemListElement).toMatchObject([{ position: 1, item: "https://shop.test/en" }, { position: 2, name: "Odd </script>", item: "https://shop.test/en/products/odd" }]);
  expect(text).not.toContain("<");
  const data = JSON.parse(text);
  expect(data).toMatchObject({ name: "Odd </script><b>", url: "https://shop.test/en/products/odd" });
  expect(data.offers.map(({ price, priceCurrency, availability }: Record<string, string>) => [price, priceCurrency, availability])).toEqual([["18.05", "CAD", "https://schema.org/InStock"], ["1000.00", "CAD", "https://schema.org/OutOfStock"]]);
});
