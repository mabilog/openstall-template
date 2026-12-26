import type { ItemDefinition } from "@/builder/store/item-definition";
import { ProductPrice, type ProductPriceProps } from "./component";

export const productPrice: ItemDefinition<ProductPriceProps> = {
  label: { en: "Price", fr: "Prix" },
  component: ProductPrice,
  content: {},
  textSize: { desktop: 22, tablet: "auto", mobile: "auto" },
  parts: { was: { en: "Price before", fr: "Prix d’avant" } },
  defaults: {},
};
