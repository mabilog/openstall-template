import type { CSSProperties } from "react";
import button from "@/blocks/button/styles.module.css";
import type { ItemRootProps } from "@/builder/store/item";
import section from "@/builder/store/section.module.css";
import { linkProps, t, type StoreData } from "@/builder/store/store-data";
import { StoreImage, type Photo } from "@/builder/store/store-image";
import styles from "./styles.module.css";

export type SlideProps = {
  root: ItemRootProps;
  store: StoreData;
  isEditing?: boolean;
  image: Photo | null;
  imageMobile: Photo | null;
  heading: string;
  text: string;
  label: string;
  link: Parameters<typeof linkProps>[1];
  darken: number;
};

/** Always in the dark colours, since its text lies on a darkened photo. */
export function Slide({ root, store, isEditing, image, imageMobile, heading, text, label, link, darken }: SlideProps) {
  const photo = image ?? imageMobile;
  const target = linkProps(store, link);
  const { index = 0, count = 1 } = store.places?.[root["data-item"]] ?? {};
  return (
    <div
      {...root}
      className={photo ? `${styles.slide} ${section.darkened}` : styles.slide}
      data-scheme="dark"
      style={{ ...root.style, "--darken": darken / 100 } as CSSProperties}
      role="group"
      aria-label={t(store, "media.slide", { number: index + 1, count })}
    >
      {photo ? <StoreImage store={store} image={photo} mobile={image && imageMobile} sizes="100vw" part="photo" className={section.behind} first={store.firstPhoto === root["data-item"]} /> : null}
      <div className={styles.content} data-part="content">
        {heading ? <h2 data-part="heading">{heading}</h2> : null}
        {text ? <p data-part="text">{text}</p> : null}
        {label && (target.href || isEditing) ? (
          <a {...target} className={button.button} data-look="filled" data-part="button">
            {label}
          </a>
        ) : null}
      </div>
    </div>
  );
}
