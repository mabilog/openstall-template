import type { ComponentType } from "react";
import type { ItemRootProps } from "@/builder/store/item";
import type { Shape } from "@/builder/store/options";
import section from "@/builder/store/section.module.css";
import styles from "./styles.module.css";

export type GalleryProps = {
  root: ItemRootProps;
  title: string;
  images: ComponentType<{ className?: string }>;
  columns: 2 | 3 | 4 | 5;
  columnsMobile: 1 | 2;
  gap: "small" | "medium" | "large";
  shape: Shape;
  enlarge: "yes" | "no";
  scheme?: "plain" | "tint" | "dark";
  align: "left" | "center";
};

/** Each photo reads `shape` and `enlarge` from store.places. */
export function Gallery({ root, title, images: Images, columns, columnsMobile, gap, align }: GalleryProps) {
  return (
    <section {...root} className={`${section.section} ${styles.gallery}`} data-align={align} data-columns={columns} data-columns-mobile={columnsMobile} data-gap={gap}>
      <div className={section.inner}>
        {title ? (
          <h2 data-part="heading" className={section.title}>
            {title}
          </h2>
        ) : null}
        <Images className={`${section.columns} ${styles.images}`} />
      </div>
    </section>
  );
}
