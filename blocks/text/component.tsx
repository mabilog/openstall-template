import type { ItemRootProps } from "@/builder/store/item";
import styles from "./styles.module.css";

export type TextProps = {
  root: ItemRootProps;
  /** Formatted text, already cleaned by the builder. */
  text: string;
  align: "left" | "center" | "right" | "inherit";
};

export function Text({ root, text, align }: TextProps) {
  return <div {...root} className={styles.text} data-align={align} dangerouslySetInnerHTML={{ __html: text }} />;
}
