import { localizedText, starter, type ItemDefinition } from "@/builder/store/item-definition";
import { moduleAlignOptions, numberOptions, schemeOptions, shapeOptions, yesNoOptions } from "@/builder/store/options";
import { Gallery, type GalleryProps } from "./component";

export const gallery: ItemDefinition<GalleryProps> = {
  label: { en: "Gallery", fr: "Galerie" },
  component: Gallery,
  content: {
    title: localizedText({ label: { en: "Heading", fr: "Titre" } }),
    images: { type: "slot", label: { en: "Photos", fr: "Photos" }, allow: ["Image"] },
  },
  style: {
    scheme: { type: "radio", label: { en: "Colours", fr: "Couleurs" }, options: schemeOptions },
    columns: { type: "radio", label: { en: "Columns", fr: "Colonnes" }, options: numberOptions(2, 3, 4, 5) },
    columnsMobile: { type: "radio", label: { en: "Columns on a phone", fr: "Colonnes sur un téléphone" }, options: numberOptions(1, 2) },
    shape: { type: "select", label: { en: "Shape of the photos", fr: "Forme des photos" }, options: shapeOptions },
    gap: {
      type: "radio",
      label: { en: "Space between photos", fr: "Espace entre les photos" },
      options: [
        { label: { en: "Small", fr: "Petit" }, value: "small" },
        { label: { en: "Medium", fr: "Moyen" }, value: "medium" },
        { label: { en: "Large", fr: "Grand" }, value: "large" },
      ],
    },
    enlarge: { type: "radio", label: { en: "Open larger when pressed", fr: "Agrandir au clic" }, options: yesNoOptions, note: { en: "A photo with a link follows its link instead.", fr: "Une photo avec un lien suit plutôt son lien." } },
    align: { type: "radio", label: { en: "Alignment of the heading", fr: "Alignement du titre" }, options: moduleAlignOptions },
  },
  parts: { heading: { en: "Heading", fr: "Titre" } },
  defaults: {
    title: { en: "Gallery", fr: "Galerie" },
    images: [starter("Image"), starter("Image"), starter("Image")],
    columns: 3,
    columnsMobile: 2,
    shape: "square",
    gap: "medium",
    enlarge: "yes",
    style: { scheme: "plain", align: "left" },
  },
};
