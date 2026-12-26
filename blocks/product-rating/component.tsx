import type { ItemRootProps } from "@/builder/store/item";
import { formatRating, Stars } from "@/builder/store/stars";
import { t, type StoreData } from "@/builder/store/store-data";
import styles from "./styles.module.css";

export type ProductRatingProps = { root: ItemRootProps; store: StoreData };

/** Leads to the reviews further down. Hidden while there are none: 0 stars would look like a bad product. */
export function ProductRating({ root, store }: ProductRatingProps) {
  const rating = store.ratings[store.current.productId ?? ""];
  return (
    <div {...root} hidden={!rating}>
      {rating ? (
        <a href="#reviews" className={styles.rating} data-part="link">
          <Stars store={store} rating={rating.average} /> <span aria-hidden="true">{formatRating(rating.average, store.locale)}</span> <span>{t(store, "reviews.count", { count: rating.count })}</span>
        </a>
      ) : null}
    </div>
  );
}
