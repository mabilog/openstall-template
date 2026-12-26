import type { ItemRootProps } from "@/builder/store/item";
import { currentProduct, localize, shownLanguage, type StoreData } from "@/builder/store/store-data";
import styles from "./styles.module.css";

export type ProductTitleProps = { root: ItemRootProps; store: StoreData };

export function ProductTitle({ root, store }: ProductTitleProps) {
  const name = currentProduct(store)?.name;
  return (
    <h1 {...root} className={styles.title} lang={shownLanguage(store, name) ?? undefined}>
      {localize(store, name)}
    </h1>
  );
}
