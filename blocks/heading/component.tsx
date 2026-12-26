import type { ItemRootProps } from "@/builder/store/item";
import styles from "./styles.module.css";

export type HeadingProps = {
  root: ItemRootProps;
  text: string;
  level: "h1" | "h2" | "h3";
  align: "left" | "center" | "right" | "inherit";
};

export function Heading({ root, text, level: Tag, align }: HeadingProps) {
  return (
    <Tag {...root} className={styles.heading} data-align={align}>
      {text}
    </Tag>
  );
}
