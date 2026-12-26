"use client";

import { useProductChoice } from "@/builder/store/product-choice";
import { t, type ClientStore } from "@/builder/store/text";

export function ChosenSku({ store }: { store: ClientStore }) {
  const sku = useProductChoice()?.variant?.sku;
  return sku ? <p>{t(store, "product.sku", { sku })}</p> : null;
}
