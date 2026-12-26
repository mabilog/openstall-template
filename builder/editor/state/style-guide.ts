import { copyItem, newItem } from "@/builder/content/edit";
import { allImages } from "@/builder/content/check";
import type { Content, ImageRef, Item } from "@/builder/content/schemas";
import { settingsOf } from "@/builder/content/walk";
import { definitions, moduleDefinitions } from "@/builder/store/definitions";

/** Stands in for a photo in a store that has none. It is not a file, so the store data must hold its address. */
export const SAMPLE_PHOTO: ImageRef = { src: "/images/style-guide-sample.svg", alt: {}, decorative: true, width: 800, height: 600 };
export const SAMPLE_PHOTO_URL = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><path fill="#b9a48c" d="M0 0h800v600H0z"/><circle cx="250" cy="200" r="70" fill="#e5d8c6"/><path fill="#8a7359" d="m0 520 260-220 160 130 140-110 240 200v80H0z"/></svg>')}`;

/** The parts of the store's own content that the examples borrow. */
function examples(content: Content) {
  const logo = [content.theme.logo.image?.src, content.theme.logo.icon?.src];
  const photos = [...new Map(allImages(content).filter(({ image }) => !logo.includes(image.src)).map(({ image }) => [image.src, image])).values()];
  let next = 0;
  return { photo: () => photos[next++ % photos.length] ?? SAMPLE_PHOTO, collections: content.collections.map(({ id }) => id) };
}

/**
 * One example of every module, in the order of the registry, as if just added, with photos, links and blocks filled
 * in. A new module or block shows up here by itself.
 */
export function guideModules(content: Content): Item[] {
  const { photo, collections } = examples(content);
  let collection = 0;
  const fill = (item: Item): Item => {
    const props = { ...item.props } as Item["props"];
    for (const { name, setting, value } of settingsOf(item)) {
      if (setting.type === "slot") {
        // Every block that fits, when the module starts empty; and one module that holds them all.
        const isEmpty = (value as Item[]).length === 0 || item.type === "CustomSection";
        props[name] = (isEmpty ? setting.allow.map(newItem) : (value as Item[])).map(fill);
      }
      // A second photo for phones would hide the first one there.
      if (setting.type === "image" && !value && name !== "imageMobile") props[name] = photo();
      if (setting.type === "video" && !value) props[name] = { service: "youtube", id: "aqz-KE-bpKQ", start: 0 };
      if (setting.type === "link" && !value) {
        if (setting.only === "url") props[name] = { kind: "url", url: "https://example.com" };
        else if (setting.only !== "collection") props[name] = { kind: "page", pageId: "home" };
        else if (collections.length > 0) props[name] = { kind: "collection", collectionId: collections[collection++ % collections.length] };
      }
    }
    // At full width they would fill the screen.
    if (item.type === "CustomSection") props.blocks = (props.blocks as Item[]).map((inner) => (inner.type === "Image" || inner.type === "Video" ? { ...inner, props: { ...inner.props, style: { ...inner.props.style, width: "narrow" as const } } } : inner));
    return { ...item, props };
  };
  return Object.keys(moduleDefinitions).map((type) => copyItem(fill(newItem(type))));
}

/** The page to draw a module on: its template, or else the home page. */
export const guidePage = (type: string): string => {
  const [, template] = /templates\/([a-z-]+)\.json$/.exec(definitions[type]?.template ?? "") ?? [];
  return template ? `template:${template}` : "home";
};
