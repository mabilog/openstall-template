import { image, starter, type ItemDefinition } from "@/builder/store/item-definition";
import { darkenSetting, moduleAlignOptions, schemeOptions } from "@/builder/store/options";
import { Hero, type HeroProps } from "./component";

export const hero: ItemDefinition<HeroProps> = {
  label: { en: "Hero", fr: "Bannière" },
  component: Hero,
  content: {
    blocks: { type: "slot", label: { en: "Blocks", fr: "Blocs" }, allow: ["Heading", "Text", "Button"] },
    image: image({ label: { en: "Photo", fr: "Photo" } }),
    imageMobile: image({ label: { en: "Another photo for phones", fr: "Autre photo pour les téléphones" } }),
  },
  style: {
    scheme: { type: "radio", label: { en: "Colours", fr: "Couleurs" }, options: schemeOptions },
    imagePlace: {
      type: "radio",
      label: { en: "Where the photo is", fr: "Place de la photo" },
      options: [
        { label: { en: "Beside the text", fr: "À côté du texte" }, value: "side" },
        { label: { en: "Behind the text", fr: "Derrière le texte" }, value: "background" },
      ],
      note: { en: "Text on a photo always takes the dark colours.", fr: "Un texte sur une photo prend toujours les couleurs foncées." },
    },
    darken: darkenSetting,
    position: {
      type: "select",
      label: { en: "Where the text is", fr: "Place du texte" },
      options: [
        { label: { en: "Top left", fr: "En haut à gauche" }, value: "top-left" },
        { label: { en: "Top center", fr: "En haut au centre" }, value: "top-center" },
        { label: { en: "Top right", fr: "En haut à droite" }, value: "top-right" },
        { label: { en: "Middle left", fr: "Au milieu à gauche" }, value: "middle-left" },
        { label: { en: "Middle center", fr: "Au milieu au centre" }, value: "middle-center" },
        { label: { en: "Middle right", fr: "Au milieu à droite" }, value: "middle-right" },
        { label: { en: "Bottom left", fr: "En bas à gauche" }, value: "bottom-left" },
        { label: { en: "Bottom center", fr: "En bas au centre" }, value: "bottom-center" },
        { label: { en: "Bottom right", fr: "En bas à droite" }, value: "bottom-right" },
      ],
      note: { en: "Beside a photo, the text is on its left or on its right.", fr: "À côté d’une photo, le texte est à sa gauche ou à sa droite." },
    },
    height: {
      type: "radio",
      label: { en: "Height", fr: "Hauteur" },
      options: [
        { label: { en: "Small", fr: "Petite" }, value: "small" },
        { label: { en: "Medium", fr: "Moyenne" }, value: "medium" },
        { label: { en: "Large", fr: "Grande" }, value: "large" },
      ],
    },
    align: { type: "radio", label: { en: "Alignment", fr: "Alignement" }, options: moduleAlignOptions },
  },
  parts: { content: { en: "Text", fr: "Texte" }, image: { en: "Photo", fr: "Photo" } },
  defaults: {
    blocks: [
      starter("Heading", { text: { en: "Say what you sell", fr: "Dites ce que vous vendez" }, level: "h2" }, 56),
      starter("Text", { text: { en: "<p>Add a sentence that makes people want to look further.</p>", fr: "<p>Ajoutez une phrase qui donne envie d’en voir plus.</p>" } }, 18),
      starter("Button", { label: { en: "Shop now", fr: "Magasiner" }, link: null, look: "filled" }, 15),
    ],
    image: null,
    imageMobile: null,
    imagePlace: "side",
    darken: 40,
    position: "middle-left",
    height: "medium",
    style: { scheme: "tint", align: "left" },
  },
};
