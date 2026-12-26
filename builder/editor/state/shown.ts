import { pageAt } from "@/builder/content/puck-data";
import { templateOf } from "@/builder/content/files";
import type { Content } from "@/builder/content/schemas";
import { pageFacts } from "@/builder/store/page-facts";
import { searchDocuments } from "@/builder/store/search/documents";
import { aboutProduct, localize, type StoreData } from "@/builder/store/store-data";

export type Picked = { product?: string; collection?: string; cart?: string; search?: string };

/** The store as the opened page shows it. A template shows the picked product or collection, or else the first; a draft too, because the owner is working on it. */
export function storeAt(built: StoreData, content: Content, pageId: string, picked: Picked): StoreData {
  const template = templateOf(pageId);
  // The draft is searched, so a new product is found before Save.
  const store: StoreData = { ...built, ...pageFacts(pageAt(content, pageId)?.modules ?? []), reviewForm: "preview", searchDocuments: () => searchDocuments(content, built) };
  if (template === "product") {
    const product = content.products.find(({ id }) => id === picked.product) ?? store.products[0] ?? content.products[0];
    return product ? aboutProduct({ ...store, products: store.products.includes(product) ? store.products : [...store.products, product] }, content, product.id) : store;
  }
  if (template === "collection") {
    const collection = store.collections.find(({ id }) => id === picked.collection) ?? store.collections[0];
    return { ...store, current: { collectionId: collection?.id } };
  }
  if (template === "cart") {
    // Examples from the store itself, so the owner sees the whole module. The shopper's cart is never touched.
    const lines = picked.cart === "empty" ? [] : store.products.flatMap(({ id, variants: [variant] }) => (variant ? [{ productId: id, variantId: variant.id, quantity: 1 }] : [])).slice(0, 2);
    return { ...store, current: { path: "cart", lines } };
  }
  if (template === "search") {
    const query = picked.search === "empty" ? "???" : localize(store, store.products[0]?.name);
    return { ...store, current: { path: "search", query } };
  }
  return { ...store, current: pageAt(content, pageId) ? { pageId } : {} };
}

