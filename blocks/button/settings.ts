import { linkTo, localizedText, type ItemDefinition } from "@/builder/store/item-definition";
import { Button, type ButtonProps } from "./component";

export const button: ItemDefinition<ButtonProps> = {
  label: { en: "Button", fr: "Bouton" },
  component: Button,
  content: { label: localizedText({ label: { en: "Label", fr: "Libellé" } }), link: linkTo({ label: { en: "Link", fr: "Lien" } }) },
  style: {
    look: {
      type: "radio",
      label: { en: "Look", fr: "Apparence" },
      options: [
        { label: { en: "Filled", fr: "Plein" }, value: "filled" },
        { label: { en: "Outline", fr: "Contour" }, value: "outline" },
      ],
    },
  },
  // Its colours are a tested pair from the theme.
  sharedStyles: { background: false },
  textSize: { desktop: 15, tablet: "auto", mobile: "auto" },
  defaults: { label: { en: "Shop now", fr: "Magasiner" }, link: null, look: "filled" },
};
