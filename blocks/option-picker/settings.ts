import type { ItemDefinition } from "@/builder/store/item-definition";
import { OptionPicker, type OptionPickerProps } from "./component";

export const optionPicker: ItemDefinition<OptionPickerProps> = {
  label: { en: "Option picker", fr: "Choix des options" },
  component: OptionPicker,
  content: {},
  sharedStyles: { align: false },
  parts: { option: { en: "One option", fr: "Une option" } },
  defaults: {},
};
