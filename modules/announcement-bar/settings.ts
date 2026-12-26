import type { ItemDefinition } from "@/builder/store/item-definition";
import { schemeOptions } from "@/builder/store/options";
import { AnnouncementBar, type AnnouncementBarProps } from "./component";

export const announcementBar: ItemDefinition<AnnouncementBarProps> = {
  label: { en: "Announcement bar", fr: "Barre d’annonce" },
  component: AnnouncementBar,
  area: "before",
  content: {
    blocks: { type: "slot", label: { en: "Blocks", fr: "Blocs" }, allow: ["Text", "Button"] },
    seconds: {
      type: "radio",
      label: { en: "Seconds for each text", fr: "Secondes par texte" },
      options: [5, 6, 7, 8, 9, 10].map((value) => ({ label: String(value), value })),
      note: { en: "Several texts take turns in the store. Here you see them all.", fr: "Plusieurs textes se relaient dans la boutique. Ici, vous les voyez tous." },
    },
  },
  style: { scheme: { type: "radio", label: { en: "Colours", fr: "Couleurs" }, options: schemeOptions } },
  sharedStyles: { align: false },
  parts: { pause: { en: "Pause button", fr: "Bouton de pause" } },
  defaults: { blocks: [], seconds: 7, style: { scheme: "dark" } },
};
