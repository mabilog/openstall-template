import type { ItemRootProps } from "@/builder/store/item";
import { hrefFor, type StoreData } from "@/builder/store/store-data";
import { forClient } from "@/builder/store/text";
import { AddButton } from "./add-button";
import styles from "./styles.module.css";

export type AddToCartProps = { root: ItemRootProps; store: StoreData };

/** Its words are store text, so they are the same everywhere and translated once. */
export function AddToCart({ root, store }: AddToCartProps) {
  return (
    <div {...root} className={styles.add}>
      <AddButton store={forClient(store, "cart")} cartHref={hrefFor(store, { kind: "cart" })!} defaultCountry={store.site.countries.default} />
    </div>
  );
}
