import { linkTo, type ItemDefinition } from "@/builder/store/item-definition";
import { SocialLinks, type SocialLinksProps } from "./component";
import { NETWORKS } from "./networks";

export const socialLinks: ItemDefinition<SocialLinksProps> = {
  label: { en: "Social links", fr: "Réseaux sociaux" },
  component: SocialLinks,
  content: Object.fromEntries(NETWORKS.map(({ id, name }) => [id, linkTo({ label: { en: name, fr: name }, only: "url" })])),
  sharedStyles: { align: false, width: false },
  defaults: Object.fromEntries(NETWORKS.map(({ id }) => [id, null])),
};
