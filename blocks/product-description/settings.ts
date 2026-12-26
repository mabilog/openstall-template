import type { ItemDefinition } from "@/builder/store/item-definition";
import { ProductDescription, type ProductDescriptionProps } from "./component";

export const productDescription: ItemDefinition<ProductDescriptionProps> = {
  label: { en: "Product description", fr: "Description du produit" },
  component: ProductDescription,
  content: {},
  textSize: { desktop: 16, tablet: "auto", mobile: "auto" },
  defaults: {},
};
