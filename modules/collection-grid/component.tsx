import type { ItemRootProps } from "@/builder/store/item";
import { productsIn, readGrid } from "@/builder/store/collection";
import { ProductCard } from "@/builder/store/product-card";
import type { SortOrder } from "@/builder/store/products";
import { RichText } from "@/builder/store/rich-text";
import { SortedCards } from "@/builder/store/sorted-cards";
import { currentCollection, hrefFor, localize, shownLanguage, type StoreData } from "@/builder/store/store-data";
import { forClient } from "@/builder/store/text";
import styles from "./styles.module.css";

export type CollectionGridProps = {
  root: ItemRootProps;
  store: StoreData;
  columns: 2 | 3 | 4;
  columnsMobile: 1 | 2;
  perPage: number;
  order: SortOrder;
  sorting: "yes" | "no";
  scheme?: "plain" | "tint" | "dark";
};

export function CollectionGrid({ root, store, columns, columnsMobile, perPage, order, sorting }: CollectionGridProps) {
  const collection = currentCollection(store);
  // The same reading of the settings as the one that decides which pages exist.
  const grid = readGrid({ perPage, order });
  const products = collection ? productsIn(store, collection, grid.order) : [];
  return (
    <section {...root} className={styles.collection} data-columns={columns} data-columns-mobile={columnsMobile}>
      <div className={styles.inner}>
        {collection ? (
          <>
            <h1 data-part="title" lang={shownLanguage(store, collection.title) ?? undefined}>
              {localize(store, collection.title)}
            </h1>
            <RichText store={store} value={collection.description} part="description" className={styles.description} />
            <SortedCards
              key={collection.id}
              store={forClient(store, "collection")}
              defaultCountry={store.site.countries.default}
              address={hrefFor(store, { kind: "collection", collectionId: collection.id }) ?? ""}
              page={store.current.page ?? 1}
              perPage={grid.perPage}
              order={grid.order}
              hasMenu={sorting === "yes" && products.length > 1}
              owners={collection.productIds}
              cards={products.map((product, index) => ({
                id: product.id,
                publishedAt: product.publishedAt,
                variants: product.variants,
                card: <ProductCard store={store} product={product} sizes={`(max-width: 767px) ${100 / columnsMobile}vw, ${Math.round(100 / columns)}vw`} heading="h2" first={index === 0 && store.firstPhoto === root["data-item"]} />,
              }))}
            />
          </>
        ) : null}
      </div>
    </section>
  );
}
