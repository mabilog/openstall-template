import type { ItemDefinition } from "@/builder/store/item-definition";
import { ProductImages, type ProductImagesProps } from "./component";

export const productImages: ItemDefinition<ProductImagesProps> = {
  label: { en: "Product images", fr: "Photos du produit" },
  component: ProductImages,
  content: {},
  sharedStyles: { align: false },
  parts: { photo: { en: "Main photo", fr: "Photo principale" }, thumbnails: { en: "Thumbnails", fr: "Vignettes" }, placeholder: { en: "Empty box without photos", fr: "Case vide sans photo" } },
  showsPhotos: true,
  defaults: {},
};
