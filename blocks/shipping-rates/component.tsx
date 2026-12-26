import type { ItemRootProps } from "@/builder/store/item";
import { CURRENCIES } from "@/builder/store/price";
import { formatMoney, type Currency } from "@/builder/store/products";
import { t, type StoreData } from "@/builder/store/store-data";
import styles from "./styles.module.css";

export type ShippingRatesProps = { root: ItemRootProps; store: StoreData };

/** The rates from the store settings. Both countries are in the page, and CSS hides one, as with every price. */
export function ShippingRates({ root, store }: ShippingRatesProps) {
  const money = (cents: number, currency: Currency) => formatMoney(cents, currency, store.locale);
  return (
    <div {...root} className={styles.rates}>
      {CURRENCIES.map((currency) => {
        const { flat, freeFrom } = store.site.shipping[currency];
        const isFree = flat === 0 || freeFrom === 0;
        return (
          <div key={currency} data-currency={currency}>
            <p data-part="rate">{isFree ? t(store, "cart.rateAlways") : t(store, "cart.rateFlat", { price: money(flat, currency) })}</p>
            {isFree || freeFrom === null ? null : <p data-part="free">{t(store, "cart.rateFree", { price: money(freeFrom, currency) })}</p>}
          </div>
        );
      })}
    </div>
  );
}
