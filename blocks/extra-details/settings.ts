import type { ItemDefinition } from "@/builder/store/item-definition";
import { ExtraDetails, type ExtraDetailsProps } from "./component";

export const extraDetails: ItemDefinition<ExtraDetailsProps> = {
  label: { en: "Extra details", fr: "Détails supplémentaires" },
  component: ExtraDetails,
  content: {},
  sharedStyles: { align: false },
  parts: { row: { en: "One row", fr: "Une ligne" } },
  defaults: {},
};
