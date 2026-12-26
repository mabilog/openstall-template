import type { ItemDefinition } from "@/builder/store/item-definition";
import { CountrySwitcher, type CountrySwitcherProps } from "./component";

export const countrySwitcher: ItemDefinition<CountrySwitcherProps> = {
  label: { en: "Country switcher", fr: "Choix du pays" },
  component: CountrySwitcher,
  content: {},
  // It sits in a row beside the menu, where these two do nothing.
  sharedStyles: { align: false, width: false },
  parts: { menu: { en: "Menu", fr: "Menu" } },
  defaults: {},
};
