"use client";

import { SalePrice } from "@/builder/store/price";
import { useProductChoice } from "@/builder/store/product-choice";
import { cardSale, variantSale, type Currency } from "@/builder/store/products";
import type { ClientStore } from "@/builder/store/text";

/** The price of the chosen variant, or the lowest one while the choice fits none. A new price is read out. */
export function ChosenPrice({ store }: { store: ClientStore }) {
  const product = useProductChoice();
  if (!product) return null;
  const sale = (currency: Currency) => (product.variant ? variantSale(product.variant, currency) : cardSale(product, currency));
  return (
    <p aria-live="polite" aria-atomic>
      <SalePrice store={store} sales={{ CAD: sale("CAD"), USD: sale("USD") }} />
    </p>
  );
}
