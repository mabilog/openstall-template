import { localizedText, starter, type ItemDefinition } from "@/builder/store/item-definition";
import { moduleAlignOptions, schemeOptions, yesNoOptions } from "@/builder/store/options";
import { Faq, type FaqProps } from "./component";

const question = (en: [string, string], fr: [string, string]) => starter("Question", { question: { en: en[0], fr: fr[0] }, answer: { en: `<p>${en[1]}</p>`, fr: `<p>${fr[1]}</p>` } });

export const faq: ItemDefinition<FaqProps> = {
  label: { en: "Questions and answers", fr: "Questions et réponses" },
  component: Faq,
  content: {
    title: localizedText({ label: { en: "Heading", fr: "Titre" } }),
    questions: { type: "slot", label: { en: "Questions", fr: "Questions" }, allow: ["Question"] },
  },
  style: {
    scheme: { type: "radio", label: { en: "Colours", fr: "Couleurs" }, options: schemeOptions },
    openFirst: { type: "radio", label: { en: "Open the first question", fr: "Ouvrir la première question" }, options: yesNoOptions, note: { en: "Every answer shows while you edit.", fr: "Toutes les réponses se voient pendant la modification." } },
    oneOpen: { type: "radio", label: { en: "Only one open at a time", fr: "Une seule ouverte à la fois" }, options: yesNoOptions },
    align: { type: "radio", label: { en: "Alignment of the heading", fr: "Alignement du titre" }, options: moduleAlignOptions },
  },
  parts: { heading: { en: "Heading", fr: "Titre" } },
  defaults: {
    title: { en: "Questions and answers", fr: "Questions et réponses" },
    questions: [
      question(["What do people ask you most?", "Answer it here in a sentence or two."], ["Que vous demande-t-on le plus souvent ?", "Répondez-y ici en une phrase ou deux."]),
      question(["How long does an order take?", "Say how many days it takes you to prepare and send an order."], ["Combien de temps prend une commande ?", "Dites en combien de jours vous préparez et envoyez une commande."]),
      question(["How can someone reach you?", "Say where to write, and how fast you answer."], ["Comment vous joindre ?", "Dites où vous écrire et en combien de temps vous répondez."]),
    ],
    openFirst: "no",
    oneOpen: "no",
    style: { scheme: "plain", align: "left", width: "narrow" },
  },
};
