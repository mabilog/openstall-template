import type { ItemDefinition } from "@/builder/store/item-definition";
import { Menu, type MenuProps } from "./component";

export const menu: ItemDefinition<MenuProps> = {
  label: { en: "Menu", fr: "Menu" },
  component: Menu,
  content: {
    menu: { type: "menu", label: { en: "Which menu", fr: "Quel menu" } },
    look: {
      type: "radio",
      label: { en: "Shown as", fr: "Affichage" },
      options: [
        { label: { en: "Row with dropdowns", fr: "Ligne avec sous-menus" }, value: "row" },
        { label: { en: "List", fr: "Liste" }, value: "list" },
      ],
    },
  },
  sharedStyles: { align: false, width: false },
  defaults: { menu: "main", look: "row" },
};
