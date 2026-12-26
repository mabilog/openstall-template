import type { ComponentType } from "react";
import type { ItemRootProps } from "@/builder/store/item";
import type { Shape } from "@/builder/store/options";
import { Placeholder } from "@/builder/store/placeholder";
import section from "@/builder/store/section.module.css";
import type { StoreData } from "@/builder/store/store-data";
import { StoreImage, type Photo } from "@/builder/store/store-image";
import styles from "./styles.module.css";

export type ImageWithTextProps = {
  root: ItemRootProps;
  store: StoreData;
  isEditing?: boolean;
  blocks: ComponentType<{ className?: string }>;
  image: Photo | null;
  side: "left" | "right";
  imageWidth: "third" | "half" | "two-thirds";
  shape: Shape;
  mobileFirst: "image" | "text";
  scheme?: "plain" | "tint" | "dark";
  align: "left" | "center";
};

const WIDTHS = { third: 33, half: 50, "two-thirds": 67 };

export function ImageWithText({ root, store, isEditing, blocks: Blocks, image, side, imageWidth, shape, mobileFirst, align }: ImageWithTextProps) {
  return (
    <section {...root} className={section.section} data-align={align}>
      <div className={styles.inner} data-side={side} data-width={imageWidth} data-mobile-first={mobileFirst}>
        {image || isEditing ? (
          <div className={section.shape} data-shape={shape} data-part="image">
            {image ? <StoreImage store={store} image={image} sizes={`(max-width: 767px) 100vw, ${WIDTHS[imageWidth] ?? 50}vw`} first={store.firstPhoto === root["data-item"]} /> : <Placeholder className={section.placeholder} />}
          </div>
        ) : null}
        <div data-part="content" className={styles.content}>
          <Blocks className={section.blocks} />
        </div>
      </div>
    </section>
  );
}
