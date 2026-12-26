import type { ItemRootProps } from "@/builder/store/item";
import { RichText } from "@/builder/store/rich-text";
import { currentProduct, type StoreData } from "@/builder/store/store-data";
import styles from "./styles.module.css";

export type ProductDescriptionProps = { root: ItemRootProps; store: StoreData };

export function ProductDescription({ root, store }: ProductDescriptionProps) {
  return (
    <div {...root}>
      <RichText store={store} value={currentProduct(store)?.description ?? {}} className={styles.description} />
    </div>
  );
}
