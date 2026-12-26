import { localizedRichText, type ItemDefinition } from "@/builder/store/item-definition";
import { alignOptions } from "@/builder/store/options";
import { Text, type TextProps } from "./component";

export const text: ItemDefinition<TextProps> = {
  label: { en: "Text", fr: "Texte" },
  component: Text,
  content: { text: localizedRichText({ label: { en: "Text", fr: "Texte" } }) },
  style: { align: { type: "radio", label: { en: "Alignment", fr: "Alignement" }, options: alignOptions } },
  textSize: { desktop: 16, tablet: "auto", mobile: "auto" },
  defaults: { text: { en: "<p>Write something here.</p>", fr: "<p>Écrivez quelque chose ici.</p>" } },
};
