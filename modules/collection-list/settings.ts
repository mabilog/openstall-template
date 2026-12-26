import { localizedText, starter, type ItemDefinition } from "@/builder/store/item-definition";
import { moduleAlignOptions, numberOptions, schemeOptions, shapeOptions } from "@/builder/store/options";
import { CollectionList, type CollectionListProps } from "./component";

export const collectionList: ItemDefinition<CollectionListProps> = {
  label: { en: "Collection list", fr: "Liste de collections" },
  component: CollectionList,
  content: {
    title: localizedText({ label: { en: "Heading", fr: "Titre" } }),
    cards: { type: "slot", label: { en: "Collections", fr: "Collections" }, allow: ["CollectionCard"] },
  },
  style: {
    scheme: { type: "radio", label: { en: "Colours", fr: "Couleurs" }, options: schemeOptions },
    columns: { type: "radio", label: { en: "Columns", fr: "Colonnes" }, options: numberOptions(2, 3, 4, 5) },
    columnsMobile: { type: "radio", label: { en: "Columns on a phone", fr: "Colonnes sur un téléphone" }, options: numberOptions(1, 2) },
    shape: { type: "select", label: { en: "Shape of the photos", fr: "Forme des photos" }, options: shapeOptions },
    align: { type: "radio", label: { en: "Alignment", fr: "Alignement" }, options: moduleAlignOptions },
  },
  parts: { heading: { en: "Heading", fr: "Titre" } },
  defaults: { title: { en: "Our collections", fr: "Nos collections" }, cards: [starter("CollectionCard"), starter("CollectionCard"), starter("CollectionCard")], columns: 3, columnsMobile: 2, shape: "square", style: { scheme: "plain", align: "left" } },
};
