import { localizedText, type ItemDefinition } from "@/builder/store/item-definition";
import { schemeOptions } from "@/builder/store/options";
import { RelatedProducts, type RelatedProductsProps } from "./component";

export const relatedProducts: ItemDefinition<RelatedProductsProps> = {
  label: { en: "Related products", fr: "Produits semblables" },
  component: RelatedProducts,
  template: "content/templates/product.json",
  content: {
    heading: localizedText({ label: { en: "Heading", fr: "Titre" } }),
    most: { type: "radio", label: { en: "At most", fr: "Au maximum" }, options: [{ label: "4", value: 4 }, { label: "8", value: 8 }] },
  },
  style: { scheme: { type: "radio", label: { en: "Colours", fr: "Couleurs" }, options: schemeOptions } },
  parts: { heading: { en: "Heading", fr: "Titre" }, card: { en: "One product", fr: "Un produit" }, badge: { en: "Badge", fr: "Étiquette" }, price: { en: "Price", fr: "Prix" } },
  showsPhotos: true,
  defaults: { heading: { en: "You may also like", fr: "Vous aimerez aussi" }, most: 4, style: { scheme: "plain" } },
};
