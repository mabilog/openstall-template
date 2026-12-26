import { starter, type ItemDefinition } from "@/builder/store/item-definition";
import { moduleAlignOptions, schemeOptions } from "@/builder/store/options";
import { CustomSection, type CustomSectionProps } from "./component";

export const customSection: ItemDefinition<CustomSectionProps> = {
  label: { en: "Custom section", fr: "Section libre" },
  component: CustomSection,
  content: { blocks: { type: "slot", label: { en: "Blocks", fr: "Blocs" }, allow: ["Heading", "Text", "Button", "Image", "Video", "Icon", "Divider", "Spacer", "ShippingRates"] } },
  style: {
    scheme: { type: "radio", label: { en: "Colours", fr: "Couleurs" }, options: schemeOptions },
    direction: {
      type: "radio",
      label: { en: "Blocks stand", fr: "Disposition des blocs" },
      options: [
        { label: { en: "One under another", fr: "L’un sous l’autre" }, value: "column" },
        { label: { en: "Side by side", fr: "Côte à côte" }, value: "row" },
      ],
      note: { en: "Side by side, blocks that do not fit go on the next line.", fr: "Côte à côte, les blocs qui n’ont pas la place passent à la ligne." },
    },
    gap: {
      type: "radio",
      label: { en: "Space between blocks", fr: "Espace entre les blocs" },
      options: [
        { label: { en: "Small", fr: "Petit" }, value: "small" },
        { label: { en: "Medium", fr: "Moyen" }, value: "medium" },
        { label: { en: "Large", fr: "Grand" }, value: "large" },
      ],
    },
    align: { type: "radio", label: { en: "Alignment", fr: "Alignement" }, options: moduleAlignOptions },
  },
  defaults: {
    blocks: [
      starter("Icon", { icon: "sparkles", size: 48, name: {} }),
      starter("Heading", { text: { en: "Make this part your own", fr: "Faites cette partie à votre goût" }, level: "h2" }, 32),
      starter("Text", { text: { en: "<p>Put any blocks here, in any order.</p>", fr: "<p>Mettez ici les blocs que vous voulez, dans l’ordre que vous voulez.</p>" } }, 16),
    ],
    direction: "column",
    gap: "medium",
    style: { scheme: "plain", align: "center" },
  },
};
