import { image, linkTo, localizedText, type ItemDefinition } from "@/builder/store/item-definition";
import { darkenSetting } from "@/builder/store/options";
import { Slide, type SlideProps } from "./component";

export const slide: ItemDefinition<SlideProps> = {
  label: { en: "Slide", fr: "Diapositive" },
  component: Slide,
  content: {
    image: image({ label: { en: "Photo", fr: "Photo" } }),
    imageMobile: image({ label: { en: "Another photo for phones", fr: "Autre photo pour les téléphones" } }),
    heading: localizedText({ label: { en: "Heading", fr: "Titre" } }),
    text: localizedText({ label: { en: "Text", fr: "Texte" } }),
    label: localizedText({ label: { en: "Text on the button", fr: "Texte du bouton" } }),
    link: linkTo({ label: { en: "Where the button leads", fr: "Où mène le bouton" } }),
  },
  style: { darken: darkenSetting },
  sharedStyles: { width: false, marginTop: false },
  parts: { photo: { en: "Photo", fr: "Photo" }, content: { en: "Text and button", fr: "Texte et bouton" }, heading: { en: "Heading", fr: "Titre" }, text: { en: "Text", fr: "Texte" }, button: { en: "Button", fr: "Bouton" } },
  defaults: {
    image: null,
    imageMobile: null,
    heading: { en: "A new slide", fr: "Une nouvelle diapositive" },
    text: { en: "Add a photo and a short message.", fr: "Ajoutez une photo et un court message." },
    label: { en: "Shop now", fr: "Magasiner" },
    link: null,
    darken: 40,
  },
};
