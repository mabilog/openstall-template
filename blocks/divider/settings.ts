import type { ItemDefinition } from "@/builder/store/item-definition";
import { Divider, type DividerProps } from "./component";

/** Its width is the shared width setting. */
export const divider: ItemDefinition<DividerProps> = {
  label: { en: "Divider", fr: "Séparateur" },
  component: Divider,
  content: {},
  style: {
    thickness: {
      type: "radio",
      label: { en: "Thickness", fr: "Épaisseur" },
      options: [
        { label: { en: "Thin", fr: "Mince" }, value: 1 },
        { label: { en: "Medium", fr: "Moyenne" }, value: 2 },
        { label: { en: "Thick", fr: "Épaisse" }, value: 4 },
      ],
    },
  },
  sharedStyles: { background: false, radius: false, border: false },
  defaults: { thickness: 1 },
};
