"use client";

import { useProductChoice } from "@/builder/store/product-choice";
import { QuantityBox } from "@/builder/store/quantity-box";
import { t, type ClientStore } from "@/builder/store/text";

export function ChosenQuantity({ store }: { store: ClientStore }) {
  const product = useProductChoice();
  if (!product) return null;
  return <QuantityBox store={store} label={t(store, "product.quantity")} value={product.quantity} onChange={product.setQuantity} />;
}
