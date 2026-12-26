import type { ItemDefinition } from "@/builder/store/item-definition";
import { Search, type SearchProps } from "./component";

export const search: ItemDefinition<SearchProps> = {
  label: { en: "Search", fr: "Recherche" },
  component: Search,
  content: {
    look: { type: "radio", label: { en: "Shown as", fr: "Affichage" }, options: [{ label: { en: "Icon", fr: "Icône" }, value: "icon" }, { label: { en: "Box", fr: "Champ" }, value: "box" }] },
  },
  // It sits in a row beside the menu, where these two do nothing.
  sharedStyles: { align: false, width: false },
  parts: { button: { en: "Button", fr: "Bouton" }, panel: { en: "Search window", fr: "Fenêtre de recherche" } },
  defaults: { look: "icon" },
};
