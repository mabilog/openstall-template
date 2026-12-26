import type { ItemDefinition } from "@/builder/store/item-definition";
import { CartLink, type CartLinkProps } from "./component";

export const cartLink: ItemDefinition<CartLinkProps> = {
  label: { en: "Cart link", fr: "Lien vers le panier" },
  component: CartLink,
  content: {
    look: {
      type: "radio",
      label: { en: "Shown as", fr: "Affichage" },
      options: [
        { label: { en: "Icon", fr: "Icône" }, value: "icon" },
        { label: { en: "Word", fr: "Mot" }, value: "word" },
        { label: { en: "Both", fr: "Les deux" }, value: "both" },
      ],
    },
  },
  sharedStyles: { align: false, width: false },
  parts: { link: { en: "Link", fr: "Lien" }, count: { en: "Number of items", fr: "Nombre d’articles" } },
  defaults: { look: "icon" },
};
