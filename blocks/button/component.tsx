import type { ItemRootProps } from "@/builder/store/item";
import { linkProps, type StoreData } from "@/builder/store/store-data";
import styles from "./styles.module.css";

export type ButtonProps = {
  root: ItemRootProps;
  store: StoreData;
  label: string;
  link: Parameters<typeof linkProps>[1];
  look: "filled" | "outline";
};

export function Button({ root, store, label, link, look }: ButtonProps) {
  return (
    <a {...root} {...linkProps(store, link)} className={styles.button} data-look={look}>
      {label}
    </a>
  );
}
