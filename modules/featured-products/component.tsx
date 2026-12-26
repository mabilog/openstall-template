import button from "@/blocks/button/styles.module.css";
import { listedProducts } from "@/builder/store/collection";
import type { ItemRootProps } from "@/builder/store/item";
import { Placeholder } from "@/builder/store/placeholder";
import { ProductCard } from "@/builder/store/product-card";
import section from "@/builder/store/section.module.css";
import { linkProps, type StoreData } from "@/builder/store/store-data";
import styles from "./styles.module.css";

export type FeaturedProductsProps = {
  root: ItemRootProps;
  store: StoreData;
  isEditing?: boolean;
  title: string;
  products: Parameters<typeof listedProducts>[1];
  most: number;
  label: string;
  link: Parameters<typeof linkProps>[1];
  columns: 2 | 3 | 4 | 5;
  columnsMobile: 1 | 2;
  swipe: "yes" | "no";
  scheme?: "plain" | "tint" | "dark";
  align: "left" | "center";
};

/** With nothing to show, the store leaves it out. The editor keeps a place for it, and its settings say why. */
export function FeaturedProducts({ root, store, isEditing, title, products: list, most, label, link, columns, columnsMobile, swipe, align }: FeaturedProductsProps) {
  const products = listedProducts(store, list, most);
  const target = linkProps(store, link);
  if (products.length === 0 && !isEditing) return null;
  return (
    <section {...root} className={section.section} data-align={align} data-columns={columns} data-columns-mobile={columnsMobile}>
      <div className={section.inner}>
        {title ? (
          <h2 data-part="heading" className={section.title}>
            {title}
          </h2>
        ) : null}
        <ul className={`${section.columns} ${styles.cards}`} data-swipe={swipe} data-part="products">
          {products.map((product, index) => (
            <li key={product.id}>
              <ProductCard store={store} product={product} sizes={`(max-width: 767px) ${Math.round(90 / columnsMobile)}vw, ${Math.round(100 / columns)}vw`} heading={title ? "h3" : "h2"} first={index === 0 && store.firstPhoto === root["data-item"]} />
            </li>
          ))}
          {products.length === 0
            ? Array.from({ length: columns }, (_, index) => (
                <li key={index}>
                  <Placeholder />
                </li>
              ))
            : null}
        </ul>
        {label && (target.href || isEditing) ? (
          <a {...target} className={`${button.button} ${styles.button}`} data-look="outline" data-part="button">
            {label}
          </a>
        ) : null}
      </div>
    </section>
  );
}
