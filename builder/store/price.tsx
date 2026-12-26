import { formatMoney, type Currency, type Sale } from "./products";
import { t, type ClientStore } from "./text";

export const CURRENCIES: Currency[] = ["CAD", "USD"];

/**
 * The only way the store shows an amount. Both currencies are in the page, and CSS hides one from everybody,
 * screen readers too. See country.ts. An amount that is null shows nothing.
 */
export function Price({ store, amounts, className, part }: { store: Pick<ClientStore, "locale">; amounts: Record<Currency, number | null>; className?: string; part?: string }) {
  return CURRENCIES.map((currency) => {
    const cents = amounts[currency];
    return cents === null ? null : (
      <span key={currency} data-currency={currency} data-part={part} className={className}>
        {formatMoney(cents, currency, store.locale)}
      </span>
    );
  });
}

/** A product's price in words: "From", what it was before, or that it is not sold in that currency. */
export function SalePrice({ store, sales }: { store: ClientStore; sales: Record<Currency, Sale | null> }) {
  return CURRENCIES.map((currency) => {
    const sale = sales[currency];
    if (!sale) return <span key={currency} data-currency={currency}>{t(store, "price.none")}</span>;
    const now = formatMoney(sale.now, currency, store.locale);
    return (
      <span key={currency} data-currency={currency}>
        {sale.was === null ? null : (
          <>
            <span className="visually-hidden">{t(store, "price.was")} </span>
            <s data-part="was">{formatMoney(sale.was, currency, store.locale)}</s> <span className="visually-hidden">{t(store, "price.now")} </span>
          </>
        )}
        {sale.from ? t(store, "price.from", { price: now }) : now}
      </span>
    );
  });
}
