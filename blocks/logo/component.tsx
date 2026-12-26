import type { CSSProperties } from "react";
import type { ItemRootProps } from "@/builder/store/item";
import { hrefFor, type StoreData } from "@/builder/store/store-data";
import { StoreImage } from "@/builder/store/store-image";
import styles from "./styles.module.css";

export type LogoProps = { root: ItemRootProps; store: StoreData };

/** The theme's logo, or the store's name when there is none. It leads to the home page. */
export function Logo({ root, store }: LogoProps) {
  const { image, widthDesktop, widthMobile } = store.theme.logo;
  return (
    <div {...root} className={styles.logo}>
      <a
        href={hrefFor(store, { kind: "page", pageId: "home" }) ?? undefined}
        aria-label={store.site.name}
        data-part="name"
        className={styles.link}
        style={{ "--logo-desktop": `${widthDesktop}px`, "--logo-mobile": `${widthMobile}px` } as CSSProperties}
      >
        {image ? <StoreImage store={store} image={{ ...image, decorative: true }} sizes={`(max-width: 767.98px) ${widthMobile}px, ${widthDesktop}px`} className={styles.image} first /> : store.site.name}
      </a>
    </div>
  );
}
