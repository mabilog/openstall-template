import { starter, type ItemDefinition } from "@/builder/store/item-definition";
import { moduleAlignOptions, numberOptions, schemeOptions } from "@/builder/store/options";
import { Multicolumn, type MulticolumnProps } from "./component";

const column = (number: number) => ({
  type: "slot" as const,
  label: { en: `Column ${number}`, fr: `Colonne ${number}` },
  allow: ["Heading", "Text", "Button", "Image", "Icon"],
  ...(number > 2 && { shownFrom: { setting: "columns", value: number } }),
});

const filled = (icon: string, en: [string, string], fr: [string, string]) => [
  starter("Icon", { icon, size: 32, name: {} }),
  starter("Heading", { text: { en: en[0], fr: fr[0] }, level: "h3" }, 22),
  starter("Text", { text: { en: `<p>${en[1]}</p>`, fr: `<p>${fr[1]}</p>` } }, 16),
];

export const multicolumn: ItemDefinition<MulticolumnProps> = {
  label: { en: "Multicolumn", fr: "Colonnes multiples" },
  component: Multicolumn,
  content: {
    columns: {
      type: "radio",
      label: { en: "Columns", fr: "Colonnes" },
      options: [
        { label: "2", value: 2 },
        { label: "3", value: 3 },
        { label: "4", value: 4 },
      ],
      note: { en: "Fewer columns hide the extra ones. Their content is kept, and comes back when you raise the number.", fr: "Réduire le nombre masque les colonnes en trop. Leur contenu est gardé et revient quand vous augmentez le nombre." },
    },
    column1: column(1),
    column2: column(2),
    column3: column(3),
    column4: column(4),
  },
  style: {
    scheme: { type: "radio", label: { en: "Colours", fr: "Couleurs" }, options: schemeOptions },
    columnsMobile: { type: "radio", label: { en: "Columns on a phone", fr: "Colonnes sur un téléphone" }, options: numberOptions(1, 2) },
    align: { type: "radio", label: { en: "Alignment", fr: "Alignement" }, options: moduleAlignOptions },
  },
  parts: { columns: { en: "All columns", fr: "Toutes les colonnes" } },
  defaults: {
    columns: 3,
    columnsMobile: 1,
    column1: filled("heart", ["Your first strength", "Say in one sentence what people like about you."], ["Votre premier atout", "Dites en une phrase ce que les gens aiment chez vous."]),
    column2: filled("leaf", ["Your second strength", "Say what goes into your products."], ["Votre deuxième atout", "Dites ce que contiennent vos produits."]),
    column3: filled("truck", ["Your third strength", "Say how orders reach people."], ["Votre troisième atout", "Dites comment les commandes arrivent."]),
    column4: [],
    style: { scheme: "plain", align: "left" },
  },
};
