import { localizedText, starter, type ItemDefinition } from "@/builder/store/item-definition";
import { moduleAlignOptions, numberOptions, schemeOptions } from "@/builder/store/options";
import { Testimonials, type TestimonialsProps } from "./component";

export const testimonials: ItemDefinition<TestimonialsProps> = {
  label: { en: "Testimonials", fr: "Témoignages" },
  component: Testimonials,
  content: {
    title: localizedText({ label: { en: "Heading", fr: "Titre" } }),
    cards: { type: "slot", label: { en: "Testimonials", fr: "Témoignages" }, allow: ["Testimonial"] },
  },
  style: {
    scheme: { type: "radio", label: { en: "Colours", fr: "Couleurs" }, options: schemeOptions },
    columns: { type: "radio", label: { en: "Columns", fr: "Colonnes" }, options: numberOptions(1, 2, 3) },
    align: { type: "radio", label: { en: "Alignment", fr: "Alignement" }, options: moduleAlignOptions },
  },
  parts: { heading: { en: "Heading", fr: "Titre" } },
  defaults: {
    title: { en: "What customers say", fr: "Ce que disent les clients" },
    // What the cards say comes from the block's own starting text, which is plainly not a real quote.
    cards: [starter("Testimonial"), starter("Testimonial"), starter("Testimonial")],
    columns: 3,
    style: { scheme: "tint", align: "left" },
  },
};
