import { linkTo, localizedText, type ItemDefinition } from "@/builder/store/item-definition";
import { moduleAlignOptions, numberOptions, schemeOptions, yesNoOptions } from "@/builder/store/options";
import { FeaturedProducts, type FeaturedProductsProps } from "./component";

export const featuredProducts: ItemDefinition<FeaturedProductsProps> = {
  label: { en: "Featured products", fr: "Produits en vedette" },
  component: FeaturedProducts,
  content: {
    title: localizedText({ label: { en: "Heading", fr: "Titre" } }),
    products: { type: "products", label: { en: "Which products", fr: "Quels produits" } },
    most: { type: "select", label: { en: "At most", fr: "Au maximum" }, options: numberOptions(2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12) },
    label: localizedText({ label: { en: "Text on the button", fr: "Texte du bouton" } }),
    link: linkTo({ label: { en: "Where the button leads", fr: "Où mène le bouton" } }),
  },
  style: {
    scheme: { type: "radio", label: { en: "Colours", fr: "Couleurs" }, options: schemeOptions },
    columns: { type: "radio", label: { en: "Columns", fr: "Colonnes" }, options: numberOptions(2, 3, 4, 5) },
    columnsMobile: { type: "radio", label: { en: "Columns on a phone", fr: "Colonnes sur un téléphone" }, options: numberOptions(1, 2) },
    swipe: { type: "radio", label: { en: "Swipe sideways on a phone", fr: "Faire glisser sur un téléphone" }, options: yesNoOptions },
    align: { type: "radio", label: { en: "Alignment of the heading and button", fr: "Alignement du titre et du bouton" }, options: moduleAlignOptions },
  },
  parts: { heading: { en: "Heading", fr: "Titre" }, products: { en: "All products", fr: "Tous les produits" }, card: { en: "One product", fr: "Un produit" }, badge: { en: "Badge", fr: "Étiquette" }, price: { en: "Price", fr: "Prix" }, button: { en: "Button", fr: "Bouton" } },
  showsPhotos: true,
  defaults: {
    title: { en: "Our favourites", fr: "Nos coups de cœur" },
    products: { from: "all" },
    most: 4,
    label: { en: "See all", fr: "Tout voir" },
    link: null,
    columns: 4,
    columnsMobile: 2,
    swipe: "no",
    style: { scheme: "plain", align: "left" },
  },
};
