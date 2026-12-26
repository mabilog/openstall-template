import type { ItemRootProps } from "@/builder/store/item";
import { ProductCard } from "@/builder/store/product-card";
import type { StoreData } from "@/builder/store/store-data";
import styles from "./styles.module.css";

export type RelatedProductsProps = { root: ItemRootProps; store: StoreData; heading: string; most: 4 | 8; scheme?: "plain" | "tint" | "dark" };

/** Others from the product's first collection. Hidden when there are none. */
export function RelatedProducts({ root, store, heading, most }: RelatedProductsProps) {
  const { productId = "" } = store.current;
  const ids = store.collections.find(({ productIds }) => productIds.includes(productId))?.productIds ?? [];
  const products = ids.flatMap((id) => (id === productId ? [] : (store.products.find((product) => product.id === id) ?? []))).slice(0, most);
  return (
    <section {...root} className={styles.related} hidden={products.length === 0}>
      <div className={styles.inner}>
        <h2 data-part="heading">{heading}</h2>
        <ul className={styles.cards}>
          {products.map((product, index) => (
            <li key={product.id}>
              <ProductCard store={store} product={product} sizes="(max-width: 767px) 50vw, 25vw" heading="h3" first={index === 0 && store.firstPhoto === root["data-item"]} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
