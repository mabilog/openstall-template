import type { ItemRootProps } from "@/builder/store/item";
import { productsIn } from "@/builder/store/collection";
import { ProductCard } from "@/builder/store/product-card";
import { searchAddress, searchPlaces, searchSource } from "@/builder/store/search/places";
import { hrefFor, localize, t, type StoreData } from "@/builder/store/store-data";
import { forClient } from "@/builder/store/text";
import { SearchView } from "./search-view";
import styles from "./styles.module.css";

export type SearchResultsProps = {
  root: ItemRootProps;
  store: StoreData;
  emptyText: string;
  fallback: Parameters<typeof hrefFor>[1];
  scheme?: "plain" | "tint" | "dark";
};

/** At most this many products of the collection that shows when nothing is found. */
const MOST_INSTEAD = 4;

/** The page is the same for every search. The browser picks the cards that match. */
export function SearchResults({ root, store, emptyText, fallback }: SearchResultsProps) {
  const instead = fallback?.kind === "collection" ? store.collections.find(({ id }) => id === fallback.collectionId) : undefined;
  const card = (product: StoreData["products"][number]) => <ProductCard store={store} product={product} sizes="(max-width: 767px) 50vw, 25vw" heading="h2" />;
  return (
    <section {...root} className={styles.results}>
      <div className={styles.inner}>
        <h1 data-part="title">{t(store, "search.title")}</h1>
        <noscript>
          <p>{t(store, "search.needsScript")}</p>
          <ul>
            {store.collections.map((collection) => (
              <li key={collection.id}>
                <a href={hrefFor(store, { kind: "collection", collectionId: collection.id }) ?? undefined}>{localize(store, collection.title)}</a>
              </li>
            ))}
          </ul>
        </noscript>
        <SearchView
          store={forClient(store, "search", "collection")}
          defaultCountry={store.site.countries.default}
          address={searchAddress(store)}
          source={searchSource(store)}
          example={store.current.query}
          products={store.products.map((product) => ({ id: product.id, publishedAt: product.publishedAt, variants: product.variants, card: card(product) }))}
          places={searchPlaces(store)}
          instead={
            <>
              {emptyText ? <p>{emptyText}</p> : null}
              {instead ? (
                <ul className={styles.instead}>
                  {productsIn(store, instead, "relevant").slice(0, MOST_INSTEAD).map((product) => (
                    <li key={product.id}>{card(product)}</li>
                  ))}
                </ul>
              ) : null}
            </>
          }
        />
      </div>
    </section>
  );
}
