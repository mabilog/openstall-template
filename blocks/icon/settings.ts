import { localizedText, type ItemDefinition } from "@/builder/store/item-definition";
import { Icon, type IconProps } from "./component";

export const icon: ItemDefinition<IconProps> = {
  label: { en: "Icon", fr: "Icône" },
  component: Icon,
  content: {
    icon: { type: "icon", label: { en: "Icon", fr: "Icône" } },
    name: localizedText({ label: { en: "Description, only if the icon says something the text does not", fr: "Description, seulement si l’icône dit autre chose que le texte" } }),
  },
  style: {
    size: {
      type: "radio",
      label: { en: "Size", fr: "Taille" },
      options: [
        { label: { en: "Small", fr: "Petite" }, value: 24 },
        { label: { en: "Medium", fr: "Moyenne" }, value: 32 },
        { label: { en: "Large", fr: "Grande" }, value: 48 },
        { label: { en: "Very large", fr: "Très grande" }, value: 72 },
      ],
    },
  },
  sharedStyles: { width: false },
  defaults: { icon: "heart", name: {}, size: 32 },
};
