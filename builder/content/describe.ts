import { fileKind, isImagePath } from "./files";
import type { Files } from "./parse";
import type { Localized } from "./schemas";

export const FILE_NAMES = {
  site: "Menus and store settings",
  theme: "Theme",
  css: "Custom CSS",
  layout: "Header and footer (every page)",
  products: "Products",
  collections: "Collections",
  reviews: "Reviews",
  text: "Store text",
  template: "Template",
  "template-product": "Product page",
  "template-collection": "Collection page",
  "template-cart": "Cart page",
  "template-search": "Search page",
  "template-not-found": "Page not found",
  photo: "Photo",
};

/** What a person calls a file: its page's name, or one of FILE_NAMES. */
export function describeFile(path: string, files: Files, names: typeof FILE_NAMES = FILE_NAMES): string {
  const file = path.split("/").pop()!;
  if (isImagePath(path)) return `${names.photo}: ${file}`;
  const kind = fileKind(path);
  if (kind === "page") {
    try {
      const { title } = JSON.parse(files[path]!) as { title: Localized };
      return title.en || title.fr || file;
    } catch {
      return file.replace(".json", "");
    }
  }
  if (kind === "template") return names[`template-${file.replace(".json", "")}` as keyof typeof names] ?? names.template;
  return kind ? names[kind] : path;
}
