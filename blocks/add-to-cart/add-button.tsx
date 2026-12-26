"use client";

import { useState } from "react";
import { addToCart } from "@/builder/cart/cart";
import { MOST } from "@/builder/cart/totals";
import type { Country } from "@/builder/store/country";
import { CURRENCIES } from "@/builder/store/price";
import { useProductChoice } from "@/builder/store/product-choice";
import { isBuyable, type Currency } from "@/builder/store/products";
import { t, type ClientStore } from "@/builder/store/text";
import { useCountry } from "@/builder/store/use-country";
import styles from "./styles.module.css";

export function AddButton({ store, defaultCountry, cartHref }: { store: ClientStore; defaultCountry: Country; cartHref: string }) {
  const product = useProductChoice();
  const { currency } = useCountry(defaultCountry);
  const [added, setAdded] = useState<{ variantId: string; count: number } | null>(null);
  if (!product) return null;
  const { productId, variant, quantity } = product;
  const canBuy = (where: Currency) => variant !== null && isBuyable(variant, where);
  const add = () => {
    if (!variant) return;
    setAdded({ variantId: variant.id, count: addToCart({ productId, variantId: variant.id, quantity }) });
  };
  // Not about another choice made since.
  const shown = added?.variantId === variant?.id ? added : null;
  return (
    <>
      <button type="button" data-part="button" disabled={!canBuy(currency)} onClick={add}>
        {/* Both, like the prices, so the page is right before it knows the country. */}
        {CURRENCIES.map((where) => (
          <span key={where} data-currency={where}>
            {t(store, canBuy(where) ? "cart.addToCart" : "cart.unavailable")}
          </span>
        ))}
      </button>
      <div className={styles.message} data-part="message">
        <span role="status">{shown ? t(store, shown.count === MOST ? "cart.full" : "cart.added", { count: shown.count }) : ""}</span>
        {shown ? <a href={cartHref}>{t(store, "cart.view")}</a> : null}
      </div>
    </>
  );
}
