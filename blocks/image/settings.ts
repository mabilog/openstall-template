import { image as photo, linkTo, type ItemDefinition } from "@/builder/store/item-definition";
import { shapeOptions } from "@/builder/store/options";
import { Image, type ImageProps } from "./component";

/** Its width is the shared width setting. */
export const image: ItemDefinition<ImageProps> = {
  label: { en: "Image", fr: "Image" },
  component: Image,
  content: { image: photo({ label: { en: "Photo", fr: "Photo" } }), link: linkTo({ label: { en: "Link", fr: "Lien" } }) },
  style: { shape: { type: "select", label: { en: "Shape", fr: "Forme" }, options: shapeOptions, note: { en: "In a gallery, all photos have the shape picked for the gallery.", fr: "Dans une galerie, toutes les photos ont la forme choisie pour la galerie." } } },
  parts: { photo: { en: "Photo", fr: "Photo" } },
  defaults: { image: null, link: null, shape: "natural" },
};
