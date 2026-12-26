import type { ComponentType } from "react";
import { CURRENCY_OF } from "@/builder/store/country";
import type { ItemRootProps } from "@/builder/store/item";
import { ProductChoice } from "@/builder/store/product-choice";
import { isBuyable } from "@/builder/store/products";
import { currentProduct, localize, shownLanguage, type StoreData } from "@/builder/store/store-data";
import styles from "./styles.module.css";

type Slot = ComponentType<{ className?: string }>;

export type ProductDetailsProps = {
  root: ItemRootProps;
  store: StoreData;
  images: Slot;
  details: Slot;
  side: "left" | "right";
  size: "small" | "medium" | "large";
  sticky: "yes" | "no";
  scheme?: "plain" | "tint" | "dark";
};

/** What a shopper needs to choose and buy the product of this page. Its blocks share the choice. */
export function ProductDetails({ root, store, images: Images, details: Details, side, size, sticky }: ProductDetailsProps) {
  const product = currentProduct(store);
  const named = (value: Parameters<typeof localize>[1]) => ({ text: localize(store, value), lang: shownLanguage(store, value) ?? undefined });
  const options = (product?.options ?? []).map(({ id, name, values }) => {
    const { text, lang } = named(name);
    return { id, name: text, lang, values: values.map((value) => ({ id: value.id, label: named(value.label).text, lang: named(value.label).lang })) };
  });
  const variants = product?.variants ?? [];
  const first = variants.find((variant) => isBuyable(variant, CURRENCY_OF[store.site.countries.default])) ?? variants[0];
  return (
    <section {...root} className={styles.product} data-side={side} data-size={size} data-sticky={sticky}>
      {/* Another product, picked in the editor, starts with its own choice. */}
      <ProductChoice key={product?.id} productId={product?.id ?? ""} options={options} variants={variants} firstId={first?.id}>
        <div className={styles.columns}>
          <div className={styles.images}>
            <Images className={styles.slot} />
          </div>
          <div className={styles.details}>
            <Details className={styles.slot} />
          </div>
        </div>
      </ProductChoice>
    </section>
  );
}
