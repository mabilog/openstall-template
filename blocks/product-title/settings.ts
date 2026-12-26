import type { ItemDefinition } from "@/builder/store/item-definition";
import { ProductTitle, type ProductTitleProps } from "./component";

export const productTitle: ItemDefinition<ProductTitleProps> = {
  label: { en: "Product name", fr: "Nom du produit" },
  component: ProductTitle,
  content: {},
  textSize: { desktop: 40, tablet: "auto", mobile: "auto" },
  drawsTitle: true,
  defaults: {},
};
