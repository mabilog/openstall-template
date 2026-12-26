import type { ItemDefinition } from "@/builder/store/item-definition";
import { Logo, type LogoProps } from "./component";

export const logo: ItemDefinition<LogoProps> = {
  label: { en: "Logo", fr: "Logo" },
  component: Logo,
  content: {},
  // The header decides where it stands, and the theme how wide it is.
  sharedStyles: { align: false, width: false },
  parts: { name: { en: "Logo or store name", fr: "Logo ou nom de la boutique" } },
  defaults: {},
};
