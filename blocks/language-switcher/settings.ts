import type { ItemDefinition } from "@/builder/store/item-definition";
import { LanguageSwitcher, type LanguageSwitcherProps } from "./component";

export const languageSwitcher: ItemDefinition<LanguageSwitcherProps> = {
  label: { en: "Language switcher", fr: "Choix de la langue" },
  component: LanguageSwitcher,
  content: {
    look: {
      type: "radio",
      label: { en: "Shown as", fr: "Affichage" },
      options: [
        { label: { en: "Names", fr: "Noms" }, value: "names" },
        { label: { en: "Short codes", fr: "Codes courts" }, value: "codes" },
      ],
    },
  },
  // It sits in a row beside the menu, where these two do nothing.
  sharedStyles: { align: false, width: false },
  defaults: { look: "names" },
};
