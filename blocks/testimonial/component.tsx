import type { ItemRootProps } from "@/builder/store/item";
import { Stars } from "@/builder/store/stars";
import type { StoreData } from "@/builder/store/store-data";
import { StoreImage, type Photo } from "@/builder/store/store-image";
import styles from "./styles.module.css";

export type TestimonialProps = {
  root: ItemRootProps;
  store: StoreData;
  quote: string;
  name: string;
  detail: string;
  photo: Photo | null;
  stars: number;
};

export function Testimonial({ root, store, quote, name, detail, photo, stars }: TestimonialProps) {
  return (
    <figure {...root} className={styles.card}>
      {stars > 0 ? (
        <div data-part="stars">
          <Stars store={store} rating={Math.min(5, stars)} />
        </div>
      ) : null}
      <blockquote data-part="quote">{quote}</blockquote>
      {photo || name || detail ? (
        <figcaption>
          {photo ? <StoreImage store={store} image={photo} sizes="48px" part="photo" className={styles.photo} first={store.firstPhoto === root["data-item"]} /> : null}
          <span className={styles.person}>
            {name ? <strong data-part="name">{name}</strong> : null}
            {detail ? <span data-part="detail">{detail}</span> : null}
          </span>
        </figcaption>
      ) : null}
    </figure>
  );
}
