import type { ItemRootProps } from "@/builder/store/item";
import type { StoreData } from "@/builder/store/store-data";
import { forClient } from "@/builder/store/text";
import { Options } from "./options";
import styles from "./styles.module.css";

export type OptionPickerProps = { root: ItemRootProps; store: StoreData };

export function OptionPicker({ root, store }: OptionPickerProps) {
  return (
    <div {...root} className={styles.picker}>
      <Options store={forClient(store, "cart")} defaultCountry={store.site.countries.default} />
    </div>
  );
}
