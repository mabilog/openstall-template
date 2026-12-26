import type { ItemRootProps } from "@/builder/store/item";
import type { Shape } from "@/builder/store/options";
import { PhotoWindow } from "@/builder/store/photo-window";
import { Placeholder } from "@/builder/store/placeholder";
import section from "@/builder/store/section.module.css";
import { hasText, linkProps, localize, t, type StoreData } from "@/builder/store/store-data";
import { StoreImage, type Photo } from "@/builder/store/store-image";
import styles from "./styles.module.css";

type Link = Parameters<typeof linkProps>[1];
export type ImageProps = { root: ItemRootProps; store: StoreData; isEditing?: boolean; image: Photo | null; shape: Shape; link: Link };

/** A link whose photo has no description still needs a name to be read out. */
function nameOf(store: StoreData, link: Link): string {
  if (link?.kind === "url") return link.url;
  if (link?.kind === "page") return localize(store, store.pages.find(({ id }) => id === link.pageId)?.title);
  if (link?.kind === "product") return localize(store, store.products.find(({ id }) => id === link.productId)?.name);
  if (link?.kind === "collection") return localize(store, store.collections.find(({ id }) => id === link.collectionId)?.title);
  return store.text["cart.title"] ?? "";
}

export function Image({ root, store, isEditing, image, shape, link }: ImageProps) {
  if (!image && !isEditing) return null;
  const photo = image ? <StoreImage store={store} image={image} sizes="(max-width: 767px) 100vw, (max-width: 1200px) 80vw, 1200px" first={store.firstPhoto === root["data-item"]} /> : <Placeholder className={section.placeholder} />;
  const target = linkProps(store, link);
  const isSilent = !image || image.decorative || !hasText(localize(store, image.alt));
  // In a gallery, all photos have the gallery's shape, and open larger when it says so.
  const place = store.places?.[root["data-item"]];
  const gallery = place?.type === "Gallery" ? place : null;
  const drawn = gallery ? (gallery.settings.shape as Shape) : shape;
  if (image && gallery?.settings.enlarge === "yes" && !target.href) {
    const label = t(store, "media.open", { name: isSilent ? t(store, "media.photo", { number: gallery.index + 1 }) : localize(store, image.alt) });
    return (
      <div {...root} className={styles.image}>
        <PhotoWindow photos={[{ src: image.src, label, small: <span className={section.shape} data-shape={drawn} data-part="photo">{photo}</span>, large: <StoreImage store={store} image={image} sizes="100vw" /> }]} previous="" next="" close={t(store, "media.close")} className={styles.open} />
      </div>
    );
  }
  return (
    <div {...root} className={styles.image}>
      {target.href ? (
        <a {...target} className={section.shape} data-shape={drawn} data-part="photo" aria-label={isSilent ? nameOf(store, link) : undefined}>
          {photo}
        </a>
      ) : (
        <div className={section.shape} data-shape={drawn} data-part="photo">
          {photo}
        </div>
      )}
    </div>
  );
}
