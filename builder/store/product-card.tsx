import type { Product } from "@/builder/content/schemas";
import { SalePrice } from "./price";
import { cardSale } from "./products";
import { formatRating, Stars } from "./stars";
import { hasText, hrefFor, localize, shownLanguage, type StoreData } from "./store-data";
import { StoreImage } from "./store-image";
import { forClient } from "./text";
import styles from "./product-card.module.css";

/** One product in a list. The whole card is one link. `heading` keeps the page's headings in order. */
export function ProductCard({ store, product, sizes, heading: Heading, first }: { store: StoreData; product: Product; sizes: string; heading: "h2" | "h3"; first?: boolean }) {
  const [photo, second] = product.photos;
  const { stars, shape = "square", secondPhoto, summary, badge = true } = store.theme.cards ?? { stars: false };
  const rating = store.ratings[product.id];
  return (
    <a href={hrefFor(store, { kind: "product", productId: product.id }) ?? undefined} className={styles.card} data-part="card">
      <span className={styles.photo} data-shape={shape}>
        {/* The name is beside it, so the photo adds nothing for a screen reader. */}
        {photo ? <StoreImage store={store} image={{ ...photo, decorative: true }} sizes={sizes} first={first} /> : null}
        {second && secondPhoto ? <StoreImage store={store} image={{ ...second, decorative: true }} sizes={sizes} className={styles.second} /> : null}
        {badge && hasText(localize(store, product.badge ?? undefined)) ? (
          <span className={styles.badge} data-part="badge" lang={shownLanguage(store, product.badge ?? undefined) ?? undefined}>
            {localize(store, product.badge ?? undefined)}
          </span>
        ) : null}
      </span>
      <Heading className={styles.name} lang={shownLanguage(store, product.name) ?? undefined}>
        {localize(store, product.name)}
      </Heading>
      {summary && hasText(localize(store, product.summary)) ? (
        <span className={styles.summary} data-part="summary" lang={shownLanguage(store, product.summary) ?? undefined}>
          {localize(store, product.summary)}
        </span>
      ) : null}
      {stars && rating ? (
        <span className={styles.rating} data-part="rating">
          <Stars store={store} rating={rating.average} /> <span aria-hidden="true">{formatRating(rating.average, store.locale)}</span> ({rating.count})
        </span>
      ) : null}
      <span className={styles.price} data-part="price">
        <SalePrice store={forClient(store, "price")} sales={{ CAD: cardSale(product, "CAD"), USD: cardSale(product, "USD") }} />
      </span>
    </a>
  );
}
