import type { ItemRootProps } from "@/builder/store/item";
import styles from "./styles.module.css";

export type DividerProps = { root: ItemRootProps; thickness: number };

export function Divider({ root, thickness }: DividerProps) {
  return <hr {...root} className={styles.divider} data-thickness={thickness} />;
}
