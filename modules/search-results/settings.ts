import { linkTo, localizedText, type ItemDefinition } from "@/builder/store/item-definition";
import { schemeOptions } from "@/builder/store/options";
import { SearchResults, type SearchResultsProps } from "./component";

export const searchResults: ItemDefinition<SearchResultsProps> = {
  label: { en: "Search results", fr: "Résultats de recherche" },
  component: SearchResults,
  template: "content/templates/search.json",
  required: true,
  content: {
    emptyText: localizedText({ label: { en: "Text when nothing is found", fr: "Texte quand rien n’est trouvé" } }),
    fallback: linkTo({ label: { en: "Collection shown when nothing is found", fr: "Collection affichée quand rien n’est trouvé" }, only: "collection" }),
  },
  style: { scheme: { type: "radio", label: { en: "Colours", fr: "Couleurs" }, options: schemeOptions } },
  sharedStyles: { align: false },
  parts: {
    title: { en: "Title", fr: "Titre" }, box: { en: "Search box", fr: "Champ de recherche" }, sort: { en: "Sort menu", fr: "Menu de tri" }, products: { en: "All products", fr: "Tous les produits" },
    card: { en: "One product", fr: "Un produit" }, badge: { en: "Badge", fr: "Étiquette" }, price: { en: "Price", fr: "Prix" }, pages: { en: "Page numbers", fr: "Numéros de page" }, others: { en: "Collections and pages", fr: "Collections et pages" },
  },
  drawsTitle: true,
  defaults: { emptyText: { en: "Try another word, or have a look at these.", fr: "Essayez un autre mot, ou jetez un œil à ceci." }, fallback: null, style: { scheme: "plain" } },
};
