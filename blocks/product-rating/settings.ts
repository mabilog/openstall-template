import type { ItemDefinition } from "@/builder/store/item-definition";
import { ProductRating, type ProductRatingProps } from "./component";

export const productRating: ItemDefinition<ProductRatingProps> = {
  label: { en: "Rating", fr: "Note moyenne" },
  component: ProductRating,
  content: {},
  textSize: { desktop: 16, tablet: "auto", mobile: "auto" },
  parts: { link: { en: "Stars and count", fr: "Étoiles et nombre" } },
  defaults: {},
};
