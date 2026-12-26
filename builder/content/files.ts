import { ID_PATTERN, type FileKind } from "./schemas";

const TEMPLATE_PREFIX = "template:";
/** The templates that can be opened in the editor, as if they were pages. */
export const TEMPLATE_PAGES = ["product", "collection", "cart", "search", "not-found"].map((name) => `${TEMPLATE_PREFIX}${name}`);
/** "product" for "template:product"; null for a page. */
export const templateOf = (pageId: string): string | null => (TEMPLATE_PAGES.includes(pageId) ? pageId.slice(TEMPLATE_PREFIX.length) : null);

export const TEMPLATE_NAMES = ["product", "collection", "search", "cart", "not-found"];
export const FIXED_PAGES = ["home", "privacy", "terms", "returns", "shipping"];
export const RESERVED_SLUGS = ["products", "collections", "search", "cart", "editor", "api", "images", "en", "fr"];

const FIXED_FILES: Record<string, FileKind> = {
  "content/site.json": "site",
  "content/theme.json": "theme",
  "content/custom.css": "css",
  "content/layout.json": "layout",
  "content/products.json": "products",
  "content/collections.json": "collections",
  "content/reviews.json": "reviews",
  "content/text/en.json": "text",
  "content/text/fr.json": "text",
};

export const REQUIRED_FILES = [
  ...Object.keys(FIXED_FILES).filter((path) => path !== "content/reviews.json"),
  ...FIXED_PAGES.map((id) => pagePath(id)),
  ...TEMPLATE_NAMES.map((name) => `content/templates/${name}.json`),
];

/** The file of a page, or of a template opened as a page. */
export function pagePath(id: string): string {
  const template = templateOf(id);
  return template ? `content/templates/${template}.json` : `content/pages/${id}.json`;
}

/** The kind of a content file, or null when the editor may not touch that path. */
export function fileKind(path: string): FileKind | null {
  if (Object.hasOwn(FIXED_FILES, path)) return FIXED_FILES[path] ?? null;
  const [, folder, name] = /^content\/(pages|templates)\/([^/]+)\.json$/.exec(path) ?? [];
  if (folder === "pages" && ID_PATTERN.test(name!)) return "page";
  if (folder === "templates" && TEMPLATE_NAMES.includes(name!)) return "template";
  return null;
}

/** Photos the editor may add. */
export const isUploadPath = (path: string) => /^public\/images\/[a-z0-9-]{1,100}\.(webp|jpg)$/.test(path);
/** Photos the editor may show or delete; developers may add other kinds in code. */
export const isImagePath = (path: string) => /^public\/images\/[a-z0-9-]{1,100}\.(webp|jpg|png|svg)$/.test(path);
export const imagePath = (src: string) => `public${src}`;
/** The paths of all photos named anywhere in a text, also by modules this project does not know. */
export const photosIn = (text: string): string[] => [...new Set(text.match(/\/images\/[a-z0-9-]+\.(?:webp|jpg|png|svg)/g) ?? [])].map(imagePath);

const FIRST_KEYS = ["schemaVersion", "id", "type", "slug", "name", "title"];

/** Two spaces, a fixed key order and a final newline, so Git shows only real changes. */
export function serialize(value: unknown): string {
  const rank = (key: string) => (FIRST_KEYS.indexOf(key) + 1 || FIRST_KEYS.length + 1);
  const sorted = (input: unknown): unknown => {
    if (Array.isArray(input)) return input.map(sorted);
    if (!input || typeof input !== "object") return input;
    return Object.fromEntries(
      Object.entries(input)
        .filter(([, entry]) => entry !== undefined)
        .sort(([a], [b]) => rank(a) - rank(b) || (a < b ? -1 : 1))
        .map(([key, entry]) => [key, sorted(entry)]),
    );
  };
  return `${JSON.stringify(sorted(value), null, 2)}\n`;
}
