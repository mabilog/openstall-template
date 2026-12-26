import type { ItemDefinition } from "@/builder/store/item-definition";
import { Quantity, type QuantityProps } from "./component";

export const quantity: ItemDefinition<QuantityProps> = {
  label: { en: "Quantity", fr: "Quantité" },
  component: Quantity,
  content: {},
  sharedStyles: { align: false },
  defaults: {},
};
