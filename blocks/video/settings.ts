import { image, localizedText, type ItemDefinition } from "@/builder/store/item-definition";
import { Video, type VideoProps } from "./component";

/** Its width is the shared width setting. */
export const video: ItemDefinition<VideoProps> = {
  label: { en: "Video", fr: "Vidéo" },
  component: Video,
  content: {
    video: { type: "video", label: { en: "Video on YouTube", fr: "Vidéo sur YouTube" } },
    cover: image({ label: { en: "Your own cover photo", fr: "Votre propre photo de couverture" }, note: { en: "Without one, visitors see the picture from YouTube.", fr: "Sans elle, les visiteurs voient l’image de YouTube." } }),
    title: localizedText({ label: { en: "What the video is about", fr: "Sujet de la vidéo" } }),
  },
  parts: { frame: { en: "Video", fr: "Vidéo" }, play: { en: "Play button", fr: "Bouton de lecture" } },
  defaults: { video: null, cover: null, title: { en: "Our video", fr: "Notre vidéo" } },
};
