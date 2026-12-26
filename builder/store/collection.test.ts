import { expect, test } from "vitest";
import type { Collection } from "@/builder/content/schemas";
import { product, variant } from "@/tests/helpers/products";
import { collectionPhoto, listedProducts } from "./collection";

const photo = (name: string) => ({ src: `/images/${name}.webp`, alt: {}, decorative: true, width: 10, height: 10 });
const products = ["a", "b", "c"].map((id) => product(id, [variant(id, 100, 100)], id === "b" ? { photos: [photo("b")] } : {}));
const collection = (productIds: string[], more: Partial<Collection> = {}): Collection => ({ id: "one", slug: "one", title: {}, description: {}, image: null, productIds, seo: { title: {}, description: {}, image: null }, ...more });
const ids = (...args: Parameters<typeof listedProducts>) => listedProducts(...args).map(({ id }) => id);

test("a list keeps the owner's order, stops at the most, and leaves out what is gone", () => {
  const store = { products, collections: [collection(["c", "gone", "a", "b"])] };
  expect(ids(store, { from: "collection", collectionId: "one" })).toEqual(["c", "a", "b"]);
  expect(ids(store, { from: "collection", collectionId: "one" }, 2)).toEqual(["c", "a"]);
  expect(ids(store, { from: "collection", collectionId: "deleted" })).toEqual([]);
  expect(ids(store, { from: "chosen", productIds: ["b", "gone", "a"] })).toEqual(["b", "a"]);
  expect(ids(store, { from: "all" }, 2)).toEqual(["a", "b"]);
  expect(ids(store, null)).toEqual(["a", "b", "c"]);
});

test("a collection without a photo borrows one from its products", () => {
  expect(collectionPhoto({ products }, collection(["a", "b"]))?.src).toBe("/images/b.webp");
  expect(collectionPhoto({ products }, collection(["a", "b"], { image: photo("own") }))?.src).toBe("/images/own.webp");
  expect(collectionPhoto({ products }, collection(["a"]))).toBeNull();
});
