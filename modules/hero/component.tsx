import type { ComponentType, CSSProperties } from "react";
import type { ItemRootProps } from "@/builder/store/item";
import section from "@/builder/store/section.module.css";
import type { StoreData } from "@/builder/store/store-data";
import { StoreImage, type Photo } from "@/builder/store/store-image";
import styles from "./styles.module.css";

export type HeroProps = {
  root: ItemRootProps;
  store: StoreData;
  blocks: ComponentType<{ className?: string }>;
  image: Photo | null;
  imageMobile: Photo | null;
  imagePlace: "side" | "background";
  darken: number;
  position: string;
  scheme?: "plain" | "tint" | "dark";
  height: "small" | "medium" | "large";
  align: "left" | "center";
};

export function Hero({ root, store, blocks: Blocks, image, imageMobile, imagePlace, darken, position, height, align }: HeroProps) {
  const photo = image ?? imageMobile;
  const isBehind = imagePlace === "background" && photo !== null;
  const drawn = photo ? (
    <StoreImage
      store={store}
      image={photo}
      mobile={image && imageMobile}
      part="image"
      className={isBehind ? section.behind : styles.image}
      sizes={isBehind ? "100vw" : "(max-width: 767px) 260px, 440px"}
      first={store.firstPhoto === root["data-item"]}
    />
  ) : null;
  return (
    <section
      {...root}
      // The text lies on a darkened photo, so it takes the colours made for a dark ground.
      {...(isBehind && { "data-scheme": "dark", style: { ...root.style, "--darken": darken / 100 } as CSSProperties })}
      className={isBehind ? `${styles.hero} ${section.darkened}` : styles.hero}
      data-height={height}
      data-align={align}
      data-place={isBehind ? "background" : "side"}
      data-position={position}
    >
      {isBehind ? drawn : null}
      <div className={styles.inner}>
        <div data-part="content" className={styles.content}>
          <Blocks className={styles.blocks} />
        </div>
        {isBehind ? null : drawn}
      </div>
    </section>
  );
}
