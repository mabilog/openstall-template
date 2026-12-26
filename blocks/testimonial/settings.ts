import { image, localizedText, type ItemDefinition } from "@/builder/store/item-definition";
import { numberOptions } from "@/builder/store/options";
import { Testimonial, type TestimonialProps } from "./component";

export const testimonial: ItemDefinition<TestimonialProps> = {
  label: { en: "Testimonial", fr: "Témoignage" },
  component: Testimonial,
  content: {
    quote: localizedText({ label: { en: "Quote", fr: "Citation" } }),
    name: localizedText({ label: { en: "Name", fr: "Nom" } }),
    detail: localizedText({ label: { en: "Detail, such as a town", fr: "Détail, comme une ville" } }),
    photo: image({ label: { en: "Photo", fr: "Photo" } }),
    stars: { type: "select", label: { en: "Stars", fr: "Étoiles" }, options: numberOptions(0, 1, 2, 3, 4, 5), note: { en: "0 shows no stars.", fr: "0 n’affiche aucune étoile." } },
  },
  sharedStyles: { width: false },
  parts: { stars: { en: "Stars", fr: "Étoiles" }, quote: { en: "Quote", fr: "Citation" }, photo: { en: "Photo", fr: "Photo" }, name: { en: "Name", fr: "Nom" }, detail: { en: "Detail", fr: "Détail" } },
  defaults: {
    quote: { en: "Replace with a real customer quote.", fr: "Remplacez par une vraie citation d’un client." },
    name: { en: "Customer’s name", fr: "Nom du client" },
    detail: { en: "Town", fr: "Ville" },
    photo: null,
    stars: 0,
  },
};
