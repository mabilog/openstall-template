import { expect, test } from "vitest";
import { product, variant } from "@/tests/helpers/products";
import { serialize } from "./files";
import { listChanges } from "./edit";
import { copyProduct, freeSlug, lostVariants, moved, newProduct, parsePrice, priceText, restoreProduct, withOptions, withPhotos, withStatus } from "./edit-products";

const value = (id: string) => ({ id, label: { en: id } });
const box = (...ids: string[]) => ({ id: "box", name: { en: "Box" }, values: ids.map(value) });
const glaze = (...ids: string[]) => ({ id: "glaze", name: { en: "Glaze" }, values: ids.map(value) });
const cookie = product("cookie", [variant("v6", 1800, 1400, { choice: { box: "six" } }), variant("v12", 3200, 2500, { choice: { box: "twelve" } })], { options: [box("six", "twelve")] });

test("prices are typed the English or the French way, and are whole cents", () => {
  for (const text of ["18", "18.00", "18,00", " 18,0 $", "$18"]) expect(parsePrice(text), text).toBe(1800);
  expect([parsePrice("0"), parsePrice("0,05"), parsePrice("19.99"), parsePrice(" ")]).toEqual([0, 5, 1999, null]);
  for (const text of ["18.001", "1,234.50", "-5", "abc", "1e3", ".", "18."]) expect(parsePrice(text), text).toBeUndefined();
  expect([priceText(1805, "fr"), priceText(5, "en"), priceText(null, "en")]).toEqual(["18,05", "0.05", ""]);
  for (const cents of [0, 1, 99, 100, 123456789]) expect(parsePrice(priceText(cents, "fr"))).toBe(cents);
});

test("a third box size keeps the others, and a removed one names what goes", () => {
  const more = withOptions(cookie, [box("six", "twelve", "forty")]);
  expect(more.variants.slice(0, 2)).toEqual(cookie.variants);
  expect(more.variants[2]).toMatchObject({ choice: { box: "forty" }, price: { CAD: null, USD: null } });
  expect(lostVariants(cookie, more)).toEqual([]);
  expect(lostVariants(cookie, withOptions(cookie, [box("twelve")])).map(({ id }) => id)).toEqual(["v6"]);
  expect(withOptions(cookie, [box("twelve", "six")]).variants.map(({ id }) => id)).toEqual(["v12", "v6"]);
});

test("a second option copies the prices, with new IDs, and taking it away again keeps the first", () => {
  const both = withOptions(cookie, [...cookie.options, glaze("plain", "sugar")]);
  expect(both.variants.map(({ choice, price }) => [choice.box, choice.glaze, price.CAD])).toEqual([["six", "plain", 1800], ["six", "sugar", 1800], ["twelve", "plain", 3200], ["twelve", "sugar", 3200]]);
  expect(new Set(both.variants.map(({ id }) => id)).size).toBe(4);
  expect(both.variants[0]!.id).toBe("v6");
  expect(withOptions(both, cookie.options).variants).toEqual(cookie.variants);
  expect(withOptions(cookie, []).variants).toMatchObject([{ id: "v6", choice: {} }]);
});

test("the first day on sale is set once", () => {
  const draft = newProduct("Érable & noix", "fr", [cookie]);
  expect(draft).toMatchObject({ slug: "erable-noix", status: "draft", publishedAt: null, name: { fr: "Érable & noix" } });
  const shown = withStatus(draft, "active", new Date("2026-01-02T00:00:00Z"));
  expect(shown.publishedAt).toBe("2026-01-02T00:00:00.000Z");
  expect(withStatus(withStatus(shown, "draft"), "active").publishedAt).toBe(shown.publishedAt);
});

test("a copy is a draft of its own", () => {
  const copy = copyProduct(cookie, { en: "Copy" }, [cookie]);
  expect(copy).toMatchObject({ slug: "cookie-2", status: "draft", publishedAt: null });
  expect(copy.id).not.toBe(cookie.id);
  expect(copy.variants.some(({ id }) => ["v6", "v12"].includes(id))).toBe(false);
  expect(freeSlug("???", [{ slug: "product" }], "product")).toBe("product-2");
});

test("one product goes back without the others", () => {
  const [a, b, c] = ["a", "b", "c"].map((id) => product(id, []));
  const changed = { ...b!, slug: "changed" };
  expect(restoreProduct([a!, b!], [c!, changed, a!], "b")).toEqual([c, b, a]);
  expect(restoreProduct([a!, b!], [a!, b!, c!], "c")).toEqual([a, b]);
  expect(restoreProduct([a!, b!, c!], [a!, c!], "b")).toEqual([a, b, c]);
});

test("a new order is listed as a change of the products", async () => {
  const { starter } = await import("@/tests/helpers/content");
  const { files } = await starter();
  const path = "content/products.json";
  const { products } = JSON.parse(files[path]!) as { products: unknown[] };
  const after = { ...files, [path]: serialize({ schemaVersion: 1, products: moved(products, 0, 1) }) };
  expect(listChanges(files, after, () => "Products")).toEqual([{ path, kind: "changed", name: "Products" }]);
  expect(moved([1, 2], 1, 1)).toEqual([1, 2]);
});

test("a variant keeps its photo when that is replaced, and forgets it when it is removed", () => {
  const photo = (name: string) => ({ src: `/images/${name}.webp`, alt: {}, decorative: true, width: 1, height: 1 });
  const [a, b, c] = ["a", "b", "c"].map(photo) as [ReturnType<typeof photo>, ReturnType<typeof photo>, ReturnType<typeof photo>];
  const before = product("p", [variant("one", 1, 1, { photo: b.src }), variant("two", 1, 1)], { photos: [a, b] });
  const photos = (next: (typeof a)[]) => withPhotos(before, next).variants.map((entry) => entry.photo);
  expect(photos([b, a])).toEqual([b.src, undefined]);
  expect(photos([a, c])).toEqual([c.src, undefined]);
  expect(photos([a])).toEqual([undefined, undefined]);
  expect(withPhotos(before, [a]).variants[0]).not.toHaveProperty("photo");
});
