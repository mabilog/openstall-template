"use client";

import { useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { changeCart, useCart } from "@/builder/cart/cart";
import { cartTotals, isSameLine, type CartLine } from "@/builder/cart/totals";
import type { Country } from "@/builder/store/country";
import { formatMoney, type Currency, type Variant } from "@/builder/store/products";
import { QuantityBox } from "@/builder/store/quantity-box";
import { t, type ClientStore } from "@/builder/store/text";
import { useCountry } from "@/builder/store/use-country";
import { OrderByEmail } from "./order-by-email";
import styles from "./styles.module.css";

export type CartProduct = {
  id: string;
  name: string;
  lang?: string;
  href?: string;
  variants: Variant[];
  /** By variant. */
  shown: Record<string, { options: string; photo: ReactNode }>;
};

type Props = {
  store: ClientStore;
  defaultCountry: Country;
  /** In the editor: shown instead of the cart in this browser, which then stays as it is. */
  examples?: CartLine[];
  products: CartProduct[];
  shipping: Record<Currency, { flat: number; freeFrom: number | null }>;
  note: string;
  /** Without an email there is no ordering by email. */
  shop: { name: string; email: string };
  empty: ReactNode;
};

export function CartView({ store, defaultCountry, examples, products, shipping, note, shop, empty }: Props) {
  const stored = useCart();
  const { currency } = useCountry(defaultCountry);
  const [removed, setRemoved] = useState<{ line: CartLine; index: number; name: string } | null>(null);
  const list = useRef<HTMLUListElement>(null);
  const undo = useRef<HTMLButtonElement>(null);
  const lines = examples ?? stored;
  // The server cannot know the cart, so nothing is said about it yet.
  if (!lines) return <p className={styles.loading}>{t(store, "cart.loading")}</p>;

  const change = (next: (lines: CartLine[]) => CartLine[]) => !examples && changeCart(next);
  const totals = cartTotals({ lines, products, currency, shipping: shipping[currency] });
  const money = (cents: number) => formatMoney(cents, currency, store.locale);

  const rows = lines.map((line) => {
    const product = products.find(({ id }) => id === line.productId);
    const shown = product?.shown[line.variantId];
    const isKnown = product !== undefined && shown !== undefined;
    return {
      line,
      product: isKnown ? product : null,
      photo: shown?.photo,
      options: shown?.options,
      name: isKnown ? [product.name, shown.options].filter(Boolean).join(", ") : t(store, "cart.missing"),
      sku: product?.variants.find(({ id }) => id === line.variantId)?.sku ?? "",
      sum: totals.lines.find((sum) => isSameLine(sum, line)),
      problem: totals.problems.find((problem) => isSameLine(problem, line))?.reason,
    };
  });

  const remove = (line: CartLine, index: number, name: string) => {
    if (examples) return;
    flushSync(() => {
      change((now) => now.filter((other) => !isSameLine(other, line)));
      setRemoved({ line, index, name });
    });
    // The pressed button is gone. The next thing somebody may want is to take it back.
    undo.current?.focus();
  };
  const putBack = () => {
    if (!removed) return;
    const { line, index } = removed;
    flushSync(() => {
      // Another tab may have added it again.
      change((now) => (now.some((other) => isSameLine(other, line)) ? now : now.toSpliced(index, 0, line)));
      setRemoved(null);
    });
    list.current?.querySelector<HTMLElement>(`[data-variant="${CSS.escape(line.variantId)}"] [data-remove]`)?.focus();
  };

  return (
    <>
      <div className={styles.removed}>
        <span role="status">{removed ? t(store, "cart.removed", { name: removed.name }) : ""}</span>
        {removed ? (
          <button ref={undo} type="button" onClick={putBack}>
            {t(store, "cart.undo")}
          </button>
        ) : null}
      </div>
      {lines.length === 0 ? (
        empty
      ) : (
        <div className={styles.columns}>
          <ul ref={list} className={styles.lines}>
            {rows.map(({ line, product, photo, options, name, sum, problem }, index) => (
              <li key={`${line.productId} ${line.variantId}`} className={styles.line} data-part="line" data-variant={line.variantId}>
                <div className={styles.photo}>{photo}</div>
                <div className={styles.about}>
                  <h2>
                    {product ? (
                      <a href={product.href} lang={product.lang}>
                        {product.name}
                      </a>
                    ) : (
                      name
                    )}
                  </h2>
                  {options ? <p>{options}</p> : null}
                  {sum ? <p>{t(store, "cart.each", { price: money(sum.unit) })}</p> : null}
                  {problem === "unavailable" ? <p className={styles.problem}>{t(store, "cart.notNow")}</p> : null}
                  {problem === "no-price" ? <p className={styles.problem}>{t(store, "cart.noPrice")}</p> : null}
                </div>
                <div className={styles.controls}>
                  {sum ? (
                    <QuantityBox
                      store={store}
                      label={t(store, "cart.quantity", { name })}
                      isLabelHidden
                      value={line.quantity}
                      onChange={(quantity) => change((now) => now.map((other) => (isSameLine(other, line) ? { ...other, quantity } : other)))}
                    />
                  ) : null}
                  <button type="button" data-remove aria-label={t(store, "cart.removeItem", { name })} onClick={() => remove(line, index, name)}>
                    {t(store, "cart.remove")}
                  </button>
                </div>
                <p className={styles.sum}>{sum ? money(sum.total) : null}</p>
              </li>
            ))}
          </ul>
          <div className={styles.end}>
            <dl className={styles.totals} data-part="totals">
              <div>
                <dt>{t(store, "cart.subtotal")}</dt>
                <dd>{money(totals.subtotal)}</dd>
              </div>
              {totals.lines.length > 0 ? (
                <div>
                  <dt>{t(store, "cart.shipping")}</dt>
                  <dd>{totals.shipping === 0 ? t(store, "cart.free") : money(totals.shipping)}</dd>
                </div>
              ) : null}
              <div className={styles.total}>
                <dt>{t(store, "cart.total", { currency })}</dt>
                <dd aria-live="polite">{money(totals.total)}</dd>
              </div>
            </dl>
            {totals.untilFree !== null ? <p>{t(store, "cart.untilFree", { amount: money(totals.untilFree) })}</p> : null}
            <p>{t(store, "cart.taxes")}</p>
            {note ? <p data-part="note">{note}</p> : null}
            {shop.email && totals.lines.length > 0 ? (
              <OrderByEmail
                store={store}
                to={shop.email}
                storeName={shop.name}
                lines={rows.flatMap(({ name, sku, sum }) => (sum ? [{ name, sku, quantity: sum.quantity, total: sum.total }] : []))}
                totals={totals}
                currency={currency}
              />
            ) : null}
          </div>
        </div>
      )}
    </>
  );
}
