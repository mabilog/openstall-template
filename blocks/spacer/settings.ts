import type { ItemDefinition } from "@/builder/store/item-definition";
import { Spacer, type SpacerProps } from "./component";

const steps = [
  { label: { en: "Small", fr: "Petite" }, value: "small" },
  { label: { en: "Medium", fr: "Moyenne" }, value: "medium" },
  { label: { en: "Large", fr: "Grande" }, value: "large" },
  { label: { en: "Very large", fr: "Très grande" }, value: "huge" },
];

export const spacer: ItemDefinition<SpacerProps> = {
  label: { en: "Spacer", fr: "Espace" },
  component: Spacer,
  content: {},
  style: {
    height: { type: "radio", label: { en: "Height", fr: "Hauteur" }, options: steps },
    heightMobile: { type: "radio", label: { en: "Height on a phone", fr: "Hauteur sur un téléphone" }, options: steps },
  },
  sharedStyles: { background: false, align: false, marginTop: false, width: false, radius: false, border: false },
  defaults: { height: "medium", heightMobile: "small" },
};
