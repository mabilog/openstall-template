import type { ItemDefinition } from "@/builder/store/item-definition";
import { schemeOptions } from "@/builder/store/options";
import { CollectionGrid, type CollectionGridProps } from "./component";

const numbers = (...values: number[]) => values.map((value) => ({ label: String(value), value }));

export const collectionGrid: ItemDefinition<CollectionGridProps> = {
  label: { en: "Collection grid", fr: "Grille de la collection" },
  component: CollectionGrid,
  template: "content/templates/collection.json",
  required: true,
  content: {
    perPage: { type: "radio", label: { en: "Products on a page", fr: "Produits par page" }, options: numbers(12, 24, 36, 48) },
    order: {
      type: "radio",
      label: { en: "Order shown first", fr: "Ordre affiché en premier" },
      options: [
        { label: { en: "Relevant", fr: "Pertinence" }, value: "relevant" },
        { label: { en: "Newest", fr: "Nouveautés" }, value: "newest" },
        { label: { en: "Price, low to high", fr: "Prix croissant" }, value: "price-asc" },
        { label: { en: "Price, high to low", fr: "Prix décroissant" }, value: "price-desc" },
      ],
      note: { en: "Relevant is the order you gave the products in the collection. An order by price uses the prices of the store’s default country.", fr: "Pertinence est l’ordre que vous avez donné aux produits dans la collection. Un ordre par prix utilise les prix du pays par défaut de la boutique." },
    },
    sorting: { type: "radio", label: { en: "Shoppers can sort", fr: "Les clients peuvent trier" }, options: [{ label: { en: "Yes", fr: "Oui" }, value: "yes" }, { label: { en: "No", fr: "Non" }, value: "no" }] },
  },
  style: {
    scheme: { type: "radio", label: { en: "Colours", fr: "Couleurs" }, options: schemeOptions },
    columns: { type: "radio", label: { en: "Columns", fr: "Colonnes" }, options: numbers(2, 3, 4) },
    columnsMobile: { type: "radio", label: { en: "Columns on mobile", fr: "Colonnes sur mobile" }, options: numbers(1, 2) },
  },
  sharedStyles: { align: false },
  parts: {
    title: { en: "Title", fr: "Titre" }, description: { en: "Description", fr: "Description" }, sort: { en: "Sort menu", fr: "Menu de tri" }, products: { en: "All products", fr: "Tous les produits" },
    card: { en: "One product", fr: "Un produit" }, badge: { en: "Badge", fr: "Étiquette" }, price: { en: "Price", fr: "Prix" }, pages: { en: "Page numbers", fr: "Numéros de page" },
  },
  showsPhotos: true,
  drawsTitle: true,
  defaults: { perPage: 12, order: "relevant", sorting: "yes", columns: 3, columnsMobile: 2, style: { scheme: "plain" } },
};
