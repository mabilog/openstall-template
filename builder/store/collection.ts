import type { Collection, ImageRef, Item, Product, ProductList } from "@/builder/content/schemas";
import { CURRENCY_OF } from "./country";
import { SORT_ORDERS, sortProducts, type SortOrder } from "./products";
import type { StoreData } from "./store-data";

export const PER_PAGE = [12, 24, 36, 48];

/** The settings of the grid that decide which pages a collection has. */
export const gridSettings = (modules: Item[]) => readGrid(modules.find(({ type }) => type === "CollectionGrid")?.props);

export function readGrid({ perPage, order }: Record<string, unknown> = {}): { perPage: number; order: SortOrder } {
  return {
    perPage: PER_PAGE.includes(perPage as number) ? (perPage as number) : PER_PAGE[0]!,
    order: SORT_ORDERS.find((known) => known === order) ?? "relevant",
  };
}

export const pageCount = (products: number, perPage: number): number => Math.max(1, Math.ceil(products / perPage));

/** A collection's products in an order of the owner's choice. By price, that is the price in the store's default country, since the page is the same for everyone. */
export function productsIn(store: Pick<StoreData, "products" | "site">, collection: Collection, order: SortOrder): Product[] {
  const products = collection.productIds.flatMap((id) => store.products.find((product) => product.id === id) ?? []);
  return sortProducts(products, order, CURRENCY_OF[store.site.countries.default]);
}

/** The products of a "products" setting that the store may show, in the owner's order. Those deleted or not for sale yet are left out. */
export function listedProducts(store: Pick<StoreData, "products" | "collections">, list: ProductList | null | undefined, most = Infinity): Product[] {
  if (!list || list.from === "all") return store.products.slice(0, most);
  const ids = list.from === "collection" ? store.collections.find(({ id }) => id === list.collectionId)?.productIds : list.productIds;
  return (ids ?? []).flatMap((id) => store.products.find((product) => product.id === id) ?? []).slice(0, most);
}

/** A collection's own photo, or else that of its first product that has one. */
export const collectionPhoto = (store: Pick<StoreData, "products">, collection: Collection): ImageRef | null =>
  collection.image ?? collection.productIds.flatMap((id) => store.products.find((product) => product.id === id)?.photos[0] ?? [])[0] ?? null;
