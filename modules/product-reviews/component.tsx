import type { ItemRootProps } from "@/builder/store/item";
import { PhotoWindow } from "@/builder/store/photo-window";
import { formatRating, Stars } from "@/builder/store/stars";
import { t, type StoreData } from "@/builder/store/store-data";
import { StoreImage } from "@/builder/store/store-image";
import { forClient } from "@/builder/store/text";
import { ReviewForm } from "./review-form";
import { ShowMore } from "./show-more";
import styles from "./styles.module.css";

export type ProductReviewsProps = {
  root: ItemRootProps;
  store: StoreData;
  heading: string;
  first: number;
  showBars: "yes" | "no";
  showPhotos: "yes" | "no";
  scheme?: "plain" | "tint" | "dark";
};

/** What shoppers wrote about the product. Their words are strangers' words: plain text only, never HTML and never a link. */
export function ProductReviews({ root, store, heading, first, showBars, showPhotos }: ProductReviewsProps) {
  const rating = store.ratings[store.current.productId ?? ""];
  const date = new Intl.DateTimeFormat(`${store.locale}-CA`, { dateStyle: "long", timeZone: "UTC" });
  const client = forClient(store, "reviews");
  return (
    <section {...root} id="reviews" className={styles.reviews}>
      <div className={styles.inner}>
        <h2 data-part="heading">{heading}</h2>
        {rating ? (
          <div className={styles.summary}>
            <p data-part="summary">
              <Stars store={store} rating={rating.average} /> <span aria-hidden="true">{formatRating(rating.average, store.locale)}</span> <span>{t(store, "reviews.count", { count: rating.count })}</span>
            </p>
            {showBars === "yes" ? (
              <ul className={styles.bars} data-part="bars">
                {[5, 4, 3, 2, 1].map((stars) => (
                  <li key={stars}>
                    <Stars store={store} rating={stars} />
                    <span className={styles.bar} aria-hidden="true">
                      <span style={{ width: `${(rating.stars[stars - 1]! / rating.count) * 100}%` }} />
                    </span>
                    <span>{rating.stars[stars - 1]}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : (
          <p>{t(store, "reviews.none")}</p>
        )}
        {rating || store.reviewForm ? <p className={styles.hint}>{t(store, "reviews.checked")}</p> : null}
        <ShowMore first={first} label={t(store, "reviews.more")}>
          {store.reviews.map((review) => (
            <article key={review.id} className={styles.review} data-part="review">
              <p>
                <Stars store={store} rating={review.rating} />
              </p>
              <p className={styles.by}>
                <strong>{review.name}</strong> <time dateTime={review.createdAt}>{date.format(new Date(review.createdAt))}</time>
              </p>
              <p lang={review.language} className={styles.text}>
                {review.text}
              </p>
              {showPhotos === "yes" && review.photos.length > 0 ? (
                <PhotoWindow
                  className={styles.photos}
                  previous={t(store, "reviews.previous")}
                  next={t(store, "reviews.next")}
                  close={t(store, "reviews.close")}
                  photos={review.photos.map((photo, index) => ({
                    src: photo.src,
                    label: t(store, "reviews.photo", { number: index + 1, name: review.name }),
                    small: <StoreImage store={store} image={{ ...photo, decorative: true }} sizes="96px" />,
                    large: <StoreImage store={store} image={photo} sizes="100vw" />,
                  }))}
                />
              ) : null}
            </article>
          ))}
        </ShowMore>
        {store.reviewForm && store.current.productId ? <ReviewForm key={store.current.productId} store={client} productId={store.current.productId} isPreview={store.reviewForm === "preview"} /> : null}
      </div>
    </section>
  );
}
