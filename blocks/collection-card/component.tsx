import { collectionPhoto } from "@/builder/store/collection";
import type { ItemRootProps } from "@/builder/store/item";
import type { Shape } from "@/builder/store/options";
import { Placeholder } from "@/builder/store/placeholder";
import section from "@/builder/store/section.module.css";
import { hrefFor, localize, shownLanguage, type StoreData } from "@/builder/store/store-data";
import { StoreImage, type Photo } from "@/builder/store/store-image";
import styles from "./styles.module.css";

export type CollectionCardProps = { root: ItemRootProps; store: StoreData; isEditing?: boolean; collection: Parameters<typeof hrefFor>[1]; image: Photo | null };

/** The whole card is one link. A collection that is gone is left out of the store. */
export function CollectionCard({ root, store, isEditing, collection: link, image }: CollectionCardProps) {
  const collection = link?.kind === "collection" ? store.collections.find(({ id }) => id === link.collectionId) : undefined;
  if (!collection && !isEditing) return null;
  const settings = store.places?.[root["data-item"]]?.settings;
  const Heading = localize(store, settings?.title as Parameters<typeof localize>[1]) ? "h3" : "h2";
  const photo = image ?? (collection ? collectionPhoto(store, collection) : null);
  return (
    <a {...root} href={collection ? (hrefFor(store, link) ?? undefined) : undefined} className={styles.card}>
      <span className={section.shape} data-shape={(settings?.shape as Shape) ?? "square"} data-part="photo">
        {/* The name is under it, so the photo adds nothing for a screen reader. */}
        {photo ? <StoreImage store={store} image={{ ...photo, decorative: true }} sizes="(max-width: 767px) 50vw, 33vw" first={store.firstPhoto === root["data-item"]} /> : <Placeholder />}
      </span>
      {collection ? (
        <Heading data-part="name" lang={shownLanguage(store, collection.title) ?? undefined}>
          {localize(store, collection.title)}
        </Heading>
      ) : null}
    </a>
  );
}
