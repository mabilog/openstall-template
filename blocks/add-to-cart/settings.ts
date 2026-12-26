import type { ItemDefinition } from "@/builder/store/item-definition";
import { AddToCart, type AddToCartProps } from "./component";

export const addToCart: ItemDefinition<AddToCartProps> = {
  label: { en: "Add to cart", fr: "Ajouter au panier" },
  component: AddToCart,
  content: {},
  // Its colours are a tested pair from the theme.
  sharedStyles: { background: false, align: false },
  textSize: { desktop: 16, tablet: "auto", mobile: "auto" },
  parts: { button: { en: "Button", fr: "Bouton" }, message: { en: "Message after adding", fr: "Message après l’ajout" } },
  defaults: {},
};
