import { image, linkTo, type ItemDefinition } from "@/builder/store/item-definition";
import { CollectionCard, type CollectionCardProps } from "./component";

export const collectionCard: ItemDefinition<CollectionCardProps> = {
  label: { en: "Collection card", fr: "Carte de collection" },
  component: CollectionCard,
  content: {
    collection: linkTo({ label: { en: "Collection", fr: "Collection" }, only: "collection" }),
    image: image({ label: { en: "Another photo", fr: "Autre photo" }, note: { en: "Without one, the card shows the collection’s photo, or that of its first product. Without a collection, the store leaves the card out.", fr: "Sans elle, la carte montre la photo de la collection, ou celle de son premier produit. Sans collection, la boutique n’affiche pas la carte." } }),
  },
  sharedStyles: { width: false },
  parts: { photo: { en: "Photo", fr: "Photo" }, name: { en: "Name", fr: "Nom" } },
  showsPhotos: true,
  defaults: { collection: null, image: null },
};
