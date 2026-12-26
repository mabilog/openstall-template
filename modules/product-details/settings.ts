import type { ItemDefinition } from "@/builder/store/item-definition";
import { schemeOptions } from "@/builder/store/options";
import { ProductDetails, type ProductDetailsProps } from "./component";

export const productDetails: ItemDefinition<ProductDetailsProps> = {
  label: { en: "Product details", fr: "Détails du produit" },
  component: ProductDetails,
  template: "content/templates/product.json",
  required: true,
  content: {
    images: { type: "slot", label: { en: "Images", fr: "Photos" }, allow: ["ProductImages", "Text"] },
    details: {
      type: "slot",
      label: { en: "Details", fr: "Détails" },
      allow: ["ProductTitle", "ProductRating", "ProductPrice", "OptionPicker", "Quantity", "AddToCart", "ProductDescription", "ExtraDetails", "ProductSku", "Heading", "Text", "Button"],
    },
  },
  style: {
    scheme: { type: "radio", label: { en: "Colours", fr: "Couleurs" }, options: schemeOptions },
    side: { type: "radio", label: { en: "Images", fr: "Photos" }, options: [{ label: { en: "Left", fr: "Gauche" }, value: "left" }, { label: { en: "Right", fr: "Droite" }, value: "right" }] },
    size: {
      type: "radio",
      label: { en: "Image size", fr: "Taille des photos" },
      options: [{ label: { en: "Small", fr: "Petite" }, value: "small" }, { label: { en: "Medium", fr: "Moyenne" }, value: "medium" }, { label: { en: "Large", fr: "Grande" }, value: "large" }],
    },
    sticky: {
      type: "radio",
      label: { en: "Details stay in view while scrolling, on desktop", fr: "Les détails restent visibles au défilement, sur ordinateur" },
      options: [{ label: { en: "Yes", fr: "Oui" }, value: "yes" }, { label: { en: "No", fr: "Non" }, value: "no" }],
    },
  },
  sharedStyles: { align: false },
  defaults: { images: [], details: [], side: "left", size: "medium", sticky: "yes", style: { scheme: "plain" } },
};
