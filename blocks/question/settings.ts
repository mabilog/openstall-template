import { localizedRichText, localizedText, type ItemDefinition } from "@/builder/store/item-definition";
import { Question, type QuestionProps } from "./component";

export const question: ItemDefinition<QuestionProps> = {
  label: { en: "Question", fr: "Question" },
  component: Question,
  content: {
    question: localizedText({ label: { en: "Question", fr: "Question" } }),
    answer: localizedRichText({ label: { en: "Answer", fr: "Réponse" } }),
  },
  sharedStyles: { align: false, width: false },
  parts: { question: { en: "Question", fr: "Question" }, answer: { en: "Answer", fr: "Réponse" } },
  defaults: {
    question: { en: "Write a question", fr: "Écrivez une question" },
    answer: { en: "<p>Write the answer.</p>", fr: "<p>Écrivez la réponse.</p>" },
  },
};
