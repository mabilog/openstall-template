import { localizedText, type ItemDefinition } from "@/builder/store/item-definition";
import { schemeOptions } from "@/builder/store/options";
import { Footer, type FooterProps } from "./component";

export const footer: ItemDefinition<FooterProps> = {
  label: { en: "Footer", fr: "Pied de page" },
  component: Footer,
  area: "after",
  required: true,
  content: {
    blocks: { type: "slot", label: { en: "Blocks", fr: "Blocs" }, allow: ["Menu", "Text", "SocialLinks"] },
    smallPrint: localizedText({ label: { en: "Small print", fr: "Petits caractères" } }),
    email: {
      type: "radio",
      label: { en: "Email link", fr: "Lien courriel" },
      options: [
        { label: { en: "Shown", fr: "Affiché" }, value: "shown" },
        { label: { en: "Hidden", fr: "Masqué" }, value: "hidden" },
      ],
      note: { en: "The contact email from Store settings.", fr: "Le courriel de contact des réglages de la boutique." },
    },
  },
  style: {
    scheme: { type: "radio", label: { en: "Colours", fr: "Couleurs" }, options: schemeOptions },
    columns: { type: "radio", label: { en: "Columns", fr: "Colonnes" }, options: [1, 2, 3, 4].map((value) => ({ label: String(value), value })) },
  },
  parts: { "small-print": { en: "Small print", fr: "Petits caractères" }, email: { en: "Email link", fr: "Lien courriel" } },
  defaults: { blocks: [], smallPrint: {}, email: "hidden", columns: 3, style: { scheme: "dark" } },
};
