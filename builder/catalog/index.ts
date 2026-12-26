import "server-only";
import { readContent } from "@/builder/content/read";
import type { Collection, Content, Product } from "@/builder/content/schemas";
import { productsOf } from "@/builder/store/products";

/** The one place store pages and server code get products from. Drafts are never in it. */
export interface Catalog {
  /** In a collection, in the owner's order; for a list of IDs, in the order given. */
  getProducts(filter?: { collectionId?: string; ids?: string[] }): Promise<Product[]>;
  getProduct(by: { id: string } | { slug: string }): Promise<Product | null>;
  getCollections(): Promise<Collection[]>;
  getCollection(by: { id: string } | { slug: string }): Promise<Collection | null>;
}

const matches = (by: { id: string } | { slug: string }) => (entry: { id: string; slug: string }) => ("id" in by ? entry.id === by.id : entry.slug === by.slug);

/** The catalogue in the content files. */
export function contentCatalog(read: () => Promise<Pick<Content, "products" | "collections">>): Catalog {
  const load = async () => productsOf(await read());
  return {
    async getProducts({ collectionId, ids } = {}) {
      const { products, collections } = await load();
      const pick = (wanted: string[]) => wanted.flatMap((id) => products.find((product) => product.id === id) ?? []);
      const inCollection = collectionId === undefined ? products : pick(collections.find(({ id }) => id === collectionId)?.productIds ?? []);
      return ids ? pick(ids).filter((product) => inCollection.includes(product)) : inCollection;
    },
    getProduct: async (by) => (await load()).products.find(matches(by)) ?? null,
    getCollections: async () => (await load()).collections,
    getCollection: async (by) => (await load()).collections.find(matches(by)) ?? null,
  };
}

export const catalog: Catalog = contentCatalog(readContent);
