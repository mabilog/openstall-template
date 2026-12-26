import { localizedText, starter, type ItemDefinition } from "@/builder/store/item-definition";
import { moduleAlignOptions, schemeOptions } from "@/builder/store/options";
import { VideoSection, type VideoSectionProps } from "./component";

/** Its width is the shared width setting. */
export const videoSection: ItemDefinition<VideoSectionProps> = {
  label: { en: "Video section", fr: "Section vidéo" },
  component: VideoSection,
  content: {
    title: localizedText({ label: { en: "Heading", fr: "Titre" } }),
    video: { type: "slot", label: { en: "Video", fr: "Vidéo" }, allow: ["Video"] },
  },
  style: {
    scheme: { type: "radio", label: { en: "Colours", fr: "Couleurs" }, options: schemeOptions },
    align: { type: "radio", label: { en: "Alignment", fr: "Alignement" }, options: moduleAlignOptions },
  },
  parts: { heading: { en: "Heading", fr: "Titre" } },
  defaults: { title: { en: "Watch how we do it", fr: "Voyez comment nous faisons" }, video: [starter("Video")], style: { scheme: "plain", align: "left", width: "narrow" } },
};
