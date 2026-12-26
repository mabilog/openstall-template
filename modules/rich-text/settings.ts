import { starter, type ItemDefinition } from "@/builder/store/item-definition";
import { moduleAlignOptions, schemeOptions } from "@/builder/store/options";
import { RichText, type RichTextProps } from "./component";

export const richText: ItemDefinition<RichTextProps> = {
  label: { en: "Rich text", fr: "Texte enrichi" },
  component: RichText,
  content: { blocks: { type: "slot", label: { en: "Blocks", fr: "Blocs" }, allow: ["Heading", "Text", "Button", "Divider", "ShippingRates"] } },
  style: {
    scheme: { type: "radio", label: { en: "Colours", fr: "Couleurs" }, options: schemeOptions },
    align: { type: "radio", label: { en: "Alignment", fr: "Alignement" }, options: moduleAlignOptions },
  },
  defaults: {
    blocks: [
      starter("Heading", { text: { en: "Give this part a title", fr: "Donnez un titre à cette partie" }, level: "h2" }, 32),
      starter("Text", { text: { en: "<p>Write a few sentences about your store, a product or a promise you make.</p>", fr: "<p>Écrivez quelques phrases sur votre boutique, un produit ou une promesse.</p>" } }, 16),
    ],
    style: { scheme: "plain", align: "left", width: "narrow" },
  },
};
