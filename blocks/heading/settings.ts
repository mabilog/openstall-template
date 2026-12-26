import { localizedText, type ItemDefinition } from "@/builder/store/item-definition";
import { alignOptions } from "@/builder/store/options";
import { Heading, type HeadingProps } from "./component";

export const heading: ItemDefinition<HeadingProps> = {
  label: { en: "Heading", fr: "Titre" },
  component: Heading,
  content: {
    text: localizedText({ label: { en: "Text", fr: "Texte" } }),
    level: {
      type: "select",
      label: { en: "Level", fr: "Niveau" },
      options: [
        { label: { en: "Page title (H1)", fr: "Titre de la page (H1)" }, value: "h1" },
        { label: { en: "Section title (H2)", fr: "Titre de section (H2)" }, value: "h2" },
        { label: { en: "Small title (H3)", fr: "Petit titre (H3)" }, value: "h3" },
      ],
    },
  },
  style: { align: { type: "radio", label: { en: "Alignment", fr: "Alignement" }, options: alignOptions } },
  textSize: { desktop: 40, tablet: "auto", mobile: "auto" },
  defaults: { text: { en: "New heading", fr: "Nouveau titre" }, level: "h2" },
};
