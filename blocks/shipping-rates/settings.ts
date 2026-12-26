import type { ItemDefinition } from "@/builder/store/item-definition";
import { ShippingRates, type ShippingRatesProps } from "./component";

export const shippingRates: ItemDefinition<ShippingRatesProps> = {
  label: { en: "Shipping rates", fr: "Frais de livraison" },
  component: ShippingRates,
  content: {},
  textSize: { desktop: 16, tablet: "auto", mobile: "auto" },
  parts: { rate: { en: "Price of shipping", fr: "Prix de la livraison" }, free: { en: "When it is free", fr: "Quand elle est gratuite" } },
  defaults: {},
};
