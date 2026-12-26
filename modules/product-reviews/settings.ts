import { localizedText, type ItemDefinition } from "@/builder/store/item-definition";
import { schemeOptions } from "@/builder/store/options";
import { ProductReviews, type ProductReviewsProps } from "./component";

const yesNo = [{ label: { en: "Yes", fr: "Oui" }, value: "yes" }, { label: { en: "No", fr: "Non" }, value: "no" }];

export const productReviews: ItemDefinition<ProductReviewsProps> = {
  label: { en: "Product reviews", fr: "Avis sur le produit" },
  component: ProductReviews,
  template: "content/templates/product.json",
  content: {
    heading: localizedText({ label: { en: "Heading", fr: "Titre" } }),
    first: { type: "select", label: { en: "Reviews shown first", fr: "Avis affichés en premier" }, options: [3, 4, 5, 6, 8, 10, 12].map((value) => ({ label: String(value), value })) },
    showBars: { type: "radio", label: { en: "A bar for each number of stars", fr: "Une barre par nombre d’étoiles" }, options: yesNo },
    showPhotos: { type: "radio", label: { en: "Photos", fr: "Photos" }, options: yesNo },
  },
  style: { scheme: { type: "radio", label: { en: "Colours", fr: "Couleurs" }, options: schemeOptions } },
  sharedStyles: { align: false },
  parts: { heading: { en: "Heading", fr: "Titre" }, summary: { en: "Average", fr: "Moyenne" }, bars: { en: "Bars", fr: "Barres" }, review: { en: "One review", fr: "Un avis" }, button: { en: "Button", fr: "Bouton" } },
  defaults: { heading: { en: "Reviews", fr: "Avis" }, first: 6, showBars: "yes", showPhotos: "yes", style: { scheme: "plain" } },
};
