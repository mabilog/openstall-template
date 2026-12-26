import type { ItemRootProps } from "@/builder/store/item";
import { RichText } from "@/builder/store/rich-text";
import { currentProduct, hasText, localize, shownLanguage, type StoreData } from "@/builder/store/store-data";
import styles from "./styles.module.css";

export type ExtraDetailsProps = { root: ItemRootProps; store: StoreData };

/** The product's titled rows. The browser opens and closes them. */
export function ExtraDetails({ root, store }: ExtraDetailsProps) {
  const rows = (currentProduct(store)?.details ?? []).filter(({ title }) => hasText(localize(store, title)));
  return (
    <div {...root} className={styles.details} hidden={rows.length === 0}>
      {rows.map(({ id, title, body }) => (
        <details key={id} data-part="row">
          <summary lang={shownLanguage(store, title) ?? undefined}>{localize(store, title)}</summary>
          <RichText store={store} value={body} className={styles.body} />
        </details>
      ))}
    </div>
  );
}
