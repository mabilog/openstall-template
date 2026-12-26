import type { ComponentType } from "react";
import type { ItemRootProps } from "@/builder/store/item";
import type { Shape } from "@/builder/store/options";
import section from "@/builder/store/section.module.css";
import styles from "./styles.module.css";

export type CollectionListProps = {
  root: ItemRootProps;
  isEditing?: boolean;
  title: string;
  cards: ComponentType<{ className?: string }>;
  columns: 2 | 3 | 4 | 5;
  columnsMobile: 1 | 2;
  shape: Shape;
  scheme?: "plain" | "tint" | "dark";
  align: "left" | "center";
};

/** Each card reads `shape` from store.places. Without a card left, the store hides the module. */
export function CollectionList({ root, isEditing, title, cards: Cards, columns, columnsMobile, align }: CollectionListProps) {
  return (
    <section {...root} className={`${section.section} ${styles.list}`} data-align={align} data-columns={columns} data-columns-mobile={columnsMobile} data-editing={isEditing || undefined}>
      <div className={section.inner}>
        {title ? (
          <h2 data-part="heading" className={section.title}>
            {title}
          </h2>
        ) : null}
        <Cards className={section.columns} />
      </div>
    </section>
  );
}
