import type { ItemRootProps } from "@/builder/store/item";
import { hrefFor, linkProps, localize, shownLanguage, t, type StoreData } from "@/builder/store/store-data";
import { StoreImage } from "@/builder/store/store-image";
import { forClient } from "@/builder/store/text";
import { CartView, type CartProduct } from "./cart-view";
import styles from "./styles.module.css";

export type CartProps = {
  root: ItemRootProps;
  store: StoreData;
  emptyText: string;
  emptyLabel: string;
  emptyLink: Parameters<typeof linkProps>[1];
  note: string;
  showNote: "yes" | "no";
  showEmail: "yes" | "no";
  scheme?: "plain" | "tint" | "dark";
};

/** The cart itself is only in the browser. The page carries what a line may show, for every product, and no descriptions. */
export function Cart({ root, store, emptyText, emptyLabel, emptyLink, note, showNote, showEmail }: CartProps) {
  const products = store.products.map(({ id, name, options, variants, photos }): CartProduct => ({
    id,
    name: localize(store, name),
    lang: shownLanguage(store, name) ?? undefined,
    href: hrefFor(store, { kind: "product", productId: id }) ?? undefined,
    variants,
    shown: Object.fromEntries(
      variants.map((variant) => {
        const photo = photos.find(({ src }) => src === variant.photo) ?? photos[0];
        const choice = options.map((option) => localize(store, option.values.find((value) => value.id === variant.choice[option.id])?.label));
        // The name is beside it, so the photo adds nothing for a screen reader.
        return [variant.id, { options: choice.filter(Boolean).join(", "), photo: photo ? <StoreImage store={store} image={{ ...photo, decorative: true }} sizes="96px" /> : null }];
      }),
    ),
  }));
  const { name, email, shipping, countries } = store.site;
  return (
    <section {...root} className={styles.cart}>
      <div className={styles.inner}>
        <h1 data-part="title">{t(store, "cart.title")}</h1>
        <CartView
          store={forClient(store, "cart", "order", "product")}
          defaultCountry={countries.default}
          examples={store.current.lines}
          products={products}
          shipping={shipping}
          note={showNote === "yes" ? note : ""}
          shop={{ name, email: showEmail === "yes" ? email : "" }}
          empty={
            <div className={styles.empty}>
              <p>{emptyText}</p>
              {emptyLabel ? (
                <a {...linkProps(store, emptyLink)} className={styles.button} data-part="button">
                  {emptyLabel}
                </a>
              ) : null}
            </div>
          }
        />
      </div>
    </section>
  );
}
