import { linkTo, localizedRichText, localizedText, type ItemDefinition } from "@/builder/store/item-definition";
import { moduleAlignOptions, schemeOptions } from "@/builder/store/options";
import { NotFoundMessage, type NotFoundMessageProps } from "./component";

export const notFoundMessage: ItemDefinition<NotFoundMessageProps> = {
  label: { en: "Not found message", fr: "Message de page introuvable" },
  component: NotFoundMessage,
  template: "content/templates/not-found.json",
  required: true,
  drawsTitle: true,
  content: {
    title: localizedText({ label: { en: "Heading", fr: "Titre" } }),
    text: localizedRichText({ label: { en: "Text", fr: "Texte" } }),
    label: localizedText({ label: { en: "Text on the button", fr: "Texte du bouton" } }),
    link: linkTo({ label: { en: "Where the button leads", fr: "Où mène le bouton" } }),
  },
  style: {
    scheme: { type: "radio", label: { en: "Colours", fr: "Couleurs" }, options: schemeOptions },
    align: { type: "radio", label: { en: "Alignment", fr: "Alignement" }, options: moduleAlignOptions },
  },
  parts: { heading: { en: "Heading", fr: "Titre" }, text: { en: "Text", fr: "Texte" }, button: { en: "Button", fr: "Bouton" } },
  defaults: {
    title: { en: "We cannot find this page", fr: "Cette page est introuvable" },
    text: { en: "<p>It may have moved, or the address may have a typing mistake.</p>", fr: "<p>Elle a peut-être changé d’adresse, ou l’adresse contient une faute de frappe.</p>" },
    label: { en: "Back to the home page", fr: "Retour à l’accueil" },
    link: { kind: "page", pageId: "home" },
    style: { scheme: "plain", align: "center" },
  },
};
