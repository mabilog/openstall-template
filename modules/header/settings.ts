import type { ItemDefinition } from "@/builder/store/item-definition";
import { alignOptions, schemeOptions } from "@/builder/store/options";
import { Header, type HeaderProps } from "./component";

export const header: ItemDefinition<HeaderProps> = {
  label: { en: "Header", fr: "En-tête" },
  component: Header,
  area: "before",
  required: true,
  content: {
    logo: { type: "slot", label: { en: "Logo", fr: "Logo" }, allow: ["Logo"] },
    panel: { type: "slot", label: { en: "Behind the menu button on small screens", fr: "Derrière le bouton du menu sur petit écran" }, allow: ["Menu", "LanguageSwitcher", "CountrySwitcher"] },
    blocks: { type: "slot", label: { en: "Always in sight", fr: "Toujours visible" }, allow: ["Search", "CartLink"] },
  },
  style: {
    scheme: { type: "radio", label: { en: "Colours", fr: "Couleurs" }, options: schemeOptions },
    logoPlace: { type: "radio", label: { en: "Logo", fr: "Logo" }, options: alignOptions.slice(0, 2) },
    fixed: {
      type: "radio",
      label: { en: "Stays on screen", fr: "Reste à l’écran" },
      options: [
        { label: { en: "Never", fr: "Jamais" }, value: "never" },
        { label: { en: "Always", fr: "Toujours" }, value: "always" },
        { label: { en: "When scrolling up", fr: "En remontant la page" }, value: "up" },
      ],
      note: { en: "Open the page in full screen to see this work.", fr: "Ouvrez la page en plein écran pour voir l’effet." },
    },
    line: {
      type: "radio",
      label: { en: "Line below", fr: "Ligne en dessous" },
      options: [
        { label: { en: "Shown", fr: "Affichée" }, value: "shown" },
        { label: { en: "None", fr: "Aucune" }, value: "none" },
      ],
    },
  },
  sharedStyles: { align: false },
  parts: { menu: { en: "Menu", fr: "Menu" }, "menu-button": { en: "Menu button on small screens", fr: "Bouton du menu sur petit écran" } },
  defaults: { logo: [], panel: [], blocks: [], logoPlace: "left", fixed: "never", line: "shown", style: { scheme: "plain" } },
};
