import type { ItemDefinition } from "@/builder/store/item-definition";
import { ProductSku, type ProductSkuProps } from "./component";

export const productSku: ItemDefinition<ProductSkuProps> = {
  label: { en: "SKU", fr: "UGS" },
  component: ProductSku,
  content: {},
  textSize: { desktop: 14, tablet: "auto", mobile: "auto" },
  defaults: {},
};
