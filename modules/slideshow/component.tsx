import type { ComponentType } from "react";
import type { ItemRootProps } from "@/builder/store/item";
import { t, type StoreData } from "@/builder/store/store-data";
import { forClient } from "@/builder/store/text";
import { Slides } from "./slides";
import styles from "./styles.module.css";

export type SlideshowProps = {
  root: ItemRootProps;
  store: StoreData;
  isEditing?: boolean;
  slides: ComponentType<{ className?: string }>;
  height: "small" | "medium" | "large";
  seconds: number;
  marks: "dots" | "numbers";
  scheme?: "plain" | "tint" | "dark";
  align: "left" | "center";
};

export function Slideshow({ root, store, isEditing, slides: Blocks, height, seconds, marks, align }: SlideshowProps) {
  return (
    <section {...root} className={styles.slideshow} data-height={height} data-align={align} aria-label={t(store, "media.slideshow")}>
      <Slides store={forClient(store, "media")} seconds={isEditing ? 0 : seconds} marks={marks}>
        <Blocks className={styles.slides} />
      </Slides>
    </section>
  );
}
