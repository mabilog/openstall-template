import { image, starter, type ItemDefinition } from "@/builder/store/item-definition";
import { moduleAlignOptions, schemeOptions, shapeOptions } from "@/builder/store/options";
import { ImageWithText, type ImageWithTextProps } from "./component";

export const imageWithText: ItemDefinition<ImageWithTextProps> = {
  label: { en: "Image with text", fr: "Image avec texte" },
  component: ImageWithText,
  content: {
    blocks: { type: "slot", label: { en: "Blocks", fr: "Blocs" }, allow: ["Heading", "Text", "Button"] },
    image: image({ label: { en: "Photo", fr: "Photo" } }),
  },
  style: {
    scheme: { type: "radio", label: { en: "Colours", fr: "Couleurs" }, options: schemeOptions },
    side: {
      type: "radio",
      label: { en: "Photo on the", fr: "Photo à" },
      options: [
        { label: { en: "Left", fr: "Gauche" }, value: "left" },
        { label: { en: "Right", fr: "Droite" }, value: "right" },
      ],
    },
    imageWidth: {
      type: "radio",
      label: { en: "Width of the photo", fr: "Largeur de la photo" },
      options: [
        { label: { en: "A third", fr: "Un tiers" }, value: "third" },
        { label: { en: "Half", fr: "La moitié" }, value: "half" },
        { label: { en: "Two thirds", fr: "Deux tiers" }, value: "two-thirds" },
      ],
    },
    shape: { type: "select", label: { en: "Shape of the photo", fr: "Forme de la photo" }, options: shapeOptions },
    mobileFirst: {
      type: "radio",
      label: { en: "First on a phone", fr: "En premier sur un téléphone" },
      options: [
        { label: { en: "Photo", fr: "Photo" }, value: "image" },
        { label: { en: "Text", fr: "Texte" }, value: "text" },
      ],
    },
    align: { type: "radio", label: { en: "Alignment", fr: "Alignement" }, options: moduleAlignOptions },
  },
  parts: { image: { en: "Photo", fr: "Photo" }, content: { en: "Text", fr: "Texte" } },
  defaults: {
    blocks: [
      starter("Heading", { text: { en: "Tell your story", fr: "Racontez votre histoire" }, level: "h2" }, 32),
      starter("Text", { text: { en: "<p>Say who makes your products, and what makes them good.</p>", fr: "<p>Dites qui fait vos produits, et ce qui les rend bons.</p>" } }, 16),
      starter("Button", { label: { en: "Learn more", fr: "En savoir plus" }, link: null, look: "outline" }, 15),
    ],
    image: null,
    side: "left",
    imageWidth: "half",
    shape: "natural",
    mobileFirst: "image",
    style: { scheme: "plain", align: "left" },
  },
};
