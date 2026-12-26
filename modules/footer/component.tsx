import type { ComponentType } from "react";
import type { ItemRootProps } from "@/builder/store/item";
import type { StoreData } from "@/builder/store/store-data";
import styles from "./styles.module.css";

export type FooterProps = {
  root: ItemRootProps;
  store: StoreData;
  blocks: ComponentType<{ className?: string }>;
  smallPrint: string;
  columns: 1 | 2 | 3 | 4;
  email: "shown" | "hidden";
  scheme?: "plain" | "tint" | "dark";
};

/** Each block has a column. The small print and the store's email address stand below. */
export function Footer({ root, store, blocks: Blocks, smallPrint, columns, email }: FooterProps) {
  const address = email === "shown" ? store.site.email : "";
  return (
    <footer {...root} className={styles.footer}>
      <div className={styles.inner} data-columns={columns}>
        <Blocks className={styles.blocks} />
        {smallPrint || address ? (
          <div className={styles.bottom}>
            {smallPrint ? <p data-part="small-print">{smallPrint}</p> : null}
            {address ? (
              <a href={`mailto:${address}`} data-part="email">
                {address}
              </a>
            ) : null}
          </div>
        ) : null}
      </div>
    </footer>
  );
}
