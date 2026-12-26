import type { ItemRootProps } from "@/builder/store/item";
import { cardSale } from "@/builder/store/products";
import { searchAddress, searchPlaces, searchSource } from "@/builder/store/search/places";
import { hrefFor, localize, shownLanguage, type StoreData } from "@/builder/store/store-data";
import { StoreImage } from "@/builder/store/store-image";
import { forClient } from "@/builder/store/text";
import { SearchPanel, type FoundProduct } from "./search-panel";

export type SearchProps = { root: ItemRootProps; store: StoreData; look: "icon" | "box" };

/** Opens a window to search in. What a result shows is in the page; the texts to search are loaded when it opens. */
export function Search({ root, store, look }: SearchProps) {
  // shortcut: every page carries a name, photo address and price for each product, load them with the index above some 300 products
  const products = store.products.map((product): FoundProduct => {
    const [photo] = product.photos;
    return {
      id: `product:${product.id}`,
      name: localize(store, product.name),
      lang: shownLanguage(store, product.name) ?? undefined,
      href: hrefFor(store, { kind: "product", productId: product.id }) ?? undefined,
      photo: photo ? <StoreImage store={store} image={{ ...photo, decorative: true }} sizes="48px" /> : null,
      sales: { CAD: cardSale(product, "CAD"), USD: cardSale(product, "USD") },
    };
  });
  return (
    <div {...root}>
      <SearchPanel store={forClient(store, "search", "price")} look={look} address={searchAddress(store)} source={searchSource(store)} products={products} places={searchPlaces(store)} />
    </div>
  );
}
