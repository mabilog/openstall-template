import type { ItemRootProps } from "@/builder/store/item";
import { forClient } from "@/builder/store/text";
import type { StoreData } from "@/builder/store/store-data";
import { ChosenPrice } from "./chosen-price";
import styles from "./styles.module.css";

export type ProductPriceProps = { root: ItemRootProps; store: StoreData };

export function ProductPrice({ root, store }: ProductPriceProps) {
  return (
    <div {...root} className={styles.price}>
      <ChosenPrice store={forClient(store, "price")} />
    </div>
  );
}
