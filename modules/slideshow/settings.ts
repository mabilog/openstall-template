import { starter, type ItemDefinition } from "@/builder/store/item-definition";
import { moduleAlignOptions, schemeOptions } from "@/builder/store/options";
import { Slideshow, type SlideshowProps } from "./component";

const seconds = (value: number) => ({ label: { en: `Every ${value} seconds`, fr: `Toutes les ${value} secondes` }, value });

export const slideshow: ItemDefinition<SlideshowProps> = {
  label: { en: "Slideshow", fr: "Diaporama" },
  component: Slideshow,
  content: { slides: { type: "slot", label: { en: "Slides", fr: "Diapositives" }, allow: ["Slide"] } },
  style: {
    scheme: { type: "radio", label: { en: "Colours of the buttons under it", fr: "Couleurs des boutons en dessous" }, options: schemeOptions },
    height: {
      type: "radio",
      label: { en: "Height", fr: "Hauteur" },
      options: [
        { label: { en: "Small", fr: "Petite" }, value: "small" },
        { label: { en: "Medium", fr: "Moyenne" }, value: "medium" },
        { label: { en: "Large", fr: "Grande" }, value: "large" },
      ],
    },
    seconds: {
      type: "select",
      label: { en: "Change by itself", fr: "Changer tout seul" },
      options: [{ label: { en: "No", fr: "Non" }, value: 0 }, ...[3, 4, 5, 6, 7, 8, 9].map(seconds)],
      note: { en: "It waits while someone points at it, and never moves for people who ask for less motion. It stands still in the editor.", fr: "Il attend tant que quelqu’un le pointe, et ne bouge jamais pour qui demande moins de mouvement. Il reste immobile dans l’éditeur." },
    },
    marks: {
      type: "radio",
      label: { en: "Marks under it", fr: "Repères en dessous" },
      options: [
        { label: { en: "Dots", fr: "Points" }, value: "dots" },
        { label: { en: "Numbers", fr: "Numéros" }, value: "numbers" },
      ],
    },
    align: { type: "radio", label: { en: "Alignment", fr: "Alignement" }, options: moduleAlignOptions },
  },
  sharedStyles: { width: false },
  parts: { controls: { en: "Buttons under the slides", fr: "Boutons sous les diapositives" } },
  defaults: {
    slides: [
      starter("Slide", { heading: { en: "Your first message", fr: "Votre premier message" } }),
      starter("Slide", { heading: { en: "Your second message", fr: "Votre deuxième message" } }),
      starter("Slide", { heading: { en: "Your third message", fr: "Votre troisième message" } }),
    ],
    height: "medium",
    seconds: 0,
    marks: "dots",
    style: { scheme: "plain", align: "left" },
  },
};
