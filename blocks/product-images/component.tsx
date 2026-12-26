import type { ItemRootProps } from "@/builder/store/item";
import { currentProduct, t, type StoreData } from "@/builder/store/store-data";
import { StoreImage } from "@/builder/store/store-image";
import { Gallery } from "./gallery";
import styles from "./styles.module.css";

export type ProductImagesProps = { root: ItemRootProps; store: StoreData };

export function ProductImages({ root, store }: ProductImagesProps) {
  const photos = currentProduct(store)?.photos ?? [];
  return (
    <div {...root} className={styles.images}>
      {photos.length === 0 ? <div className={styles.placeholder} data-part="placeholder" /> : (
        <Gallery
          label={t(store, "product.photos")}
          previous={t(store, "product.previous")}
          next={t(store, "product.next")}
          photos={photos.map((photo, index) => ({
            src: photo.src,
            label: t(store, "product.photo", { number: index + 1 }),
            large: <StoreImage store={store} image={photo} sizes="(max-width: 767px) 100vw, 50vw" first={index === 0 && store.firstPhoto === root["data-item"]} />,
            small: <StoreImage store={store} image={{ ...photo, decorative: true }} sizes="72px" />,
          }))}
        />
      )}
    </div>
  );
}
