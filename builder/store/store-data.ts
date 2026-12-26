import { LANGUAGES, type Collection, type Content, type ImageRef, type LinkRef, type Locale, type Localized, type Product, type Review, type SiteFile, type ThemeFile } from "@/builder/content/schemas";

import type { CartLine } from "@/builder/cart/totals";
import { ratingFor, type Rating } from "@/builder/catalog/ratings";
import { defaultText } from "./default-text";
import type { Place } from "./page-facts";
import { productsOf } from "./products";
import type { SearchDocument } from "./search/engine";

export { t } from "./text";

/** Everything a module may show, as plain data. See docs/context/architecture.md. */
export type StoreData = {
  locale: Locale;
  defaultLocale: Locale;
  site: SiteFile;
  theme: ThemeFile;
  text: Record<string, string>;
  pages: { id: string; slug: string; title: Localized }[];
  products: Product[];
  collections: Collection[];
  /** By product, and only for those with a review. */
  ratings: Record<string, Rating>;
  /** Those of the current product, newest first. */
  reviews: Review[];
  /** What the page is about. `path` is a page that has no other. `lines` and `query` are examples to show in the editor. */
  current: { pageId?: string; productId?: string; collectionId?: string; page?: number; path?: "cart" | "search"; lines?: CartLine[]; query?: string };
  imageUrls: Record<string, string>;
  /** By block: its place in its module. See page-facts.ts. */
  places?: Record<string, Place>;
  /** The item with the first photo of the page, which loads at once. All others wait until they are near. */
  firstPhoto?: string;
  /** Whether shoppers can write a review here. In the editor the form shows and sends nothing. */
  reviewForm?: "open" | "preview";
  /** The owner's CSS for the whole store. */
  css: string;
  /** In the editor: what can be found in the draft. The store reads a file made by the build. */
  searchDocuments?: () => SearchDocument[];
};

/** The fixed text in one language: the owner's, else the original, else one in another language. */
export function storeText(content: Pick<Content, "text">, locale: Locale): Record<string, string> {
  const sources = [content.text[locale], defaultText[locale], ...LANGUAGES.flatMap((language) => [content.text[language], defaultText[language]])];
  const keys = new Set(sources.flatMap((source) => Object.keys(source)));
  return Object.fromEntries([...keys].map((key) => [key, sources.map((source) => source[key]).find(hasText) ?? ""]));
}

/** Store pages pass the products and collections of the catalogue. The editor leaves them out, and shows those of the draft. */
export function buildStoreData(content: Content, extra: Partial<Pick<StoreData, "locale" | "imageUrls" | "current" | "products" | "collections">> = {}): StoreData {
  const defaultLocale = content.site.languages.default;
  const locale = extra.locale ?? defaultLocale;
  const reviewed = new Set(content.reviews.map(({ productId }) => productId));
  return {
    locale,
    defaultLocale,
    site: content.site,
    theme: content.theme,
    text: storeText(content, locale),
    pages: Object.values(content.pages).map(({ id, slug, title }) => ({ id, slug, title })),
    ...productsOf(content),
    ...(extra.products && { products: extra.products }),
    ...(extra.collections && { collections: extra.collections }),
    ratings: Object.fromEntries([...reviewed].map((id) => [id, ratingFor(content.reviews, id)])),
    reviews: [],
    current: extra.current ?? {},
    imageUrls: extra.imageUrls ?? {},
    css: content.css,
  };
}

/**
 * How the store data reaches every item. Puck searches each object it is given for
 * keys named like a slot, so the theme's "modules" would be taken for the page's.
 * It does not look inside a function.
 */
export const storeMetadata = (store: StoreData) => ({ getStore: () => store });

/** Whether there is something to read. An emptied formatted text is still "<p></p>". */
export const hasText = (text: string | undefined): boolean => Boolean(text?.replace(/<[^>]*>|&nbsp;/g, "").trim());

/** The language a text is shown in: the visitor's, else the store's default, else any it was written in. */
export function shownLanguage(store: Pick<StoreData, "locale" | "defaultLocale">, value: Localized | undefined): Locale | null {
  return [store.locale, store.defaultLocale, ...LANGUAGES].find((language) => hasText(value?.[language])) ?? null;
}

/** Text in the visitor's language, or in the best other one when untranslated. */
export function localize(store: Pick<StoreData, "locale" | "defaultLocale">, value: Localized | undefined): string {
  const language = shownLanguage(store, value);
  return (language && value?.[language]) ?? "";
}

/** An address in a language: "/fr/products/ginger-snap". The words after the language are the same in both. */
export const addressIn = (locale: Locale, path = ""): string => (path ? `/${locale}/${path}` : `/${locale}`);

/** A link's address in the visitor's language, or null when what it leads to is gone. */
export function hrefFor(store: Pick<StoreData, "locale" | "pages" | "products" | "collections">, link: LinkRef | null): string | null {
  if (!link) return null;
  if (link.kind === "url") return link.url;
  if (link.kind === "cart") return addressIn(store.locale, "cart");
  if (link.kind === "page") {
    const page = store.pages.find(({ id }) => id === link.pageId);
    return page ? addressIn(store.locale, page.slug) : null;
  }
  const [folder, found] =
    link.kind === "product"
      ? ["products", store.products.find(({ id }) => id === link.productId)]
      : ["collections", store.collections.find(({ id }) => id === link.collectionId)];
  return found ? addressIn(store.locale, `${folder}/${found.slug}`) : null;
}

/** Later pages of a collection, in the order shown first, have an address of their own. */
export const collectionPageHref = (href: string, page: number): string => (page > 1 ? `${href}/page/${page}` : href);

/** The store as a product's page shows it. */
export const aboutProduct = (store: StoreData, content: Pick<Content, "reviews">, productId: string): StoreData => ({
  ...store,
  current: { productId },
  reviews: content.reviews.filter((review) => review.productId === productId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
});

/** The product or collection that the page is about. */
export const currentProduct = (store: StoreData): Product | undefined => store.products.find(({ id }) => id === store.current.productId);
export const currentCollection = (store: StoreData): Collection | undefined => store.collections.find(({ id }) => id === store.current.collectionId);

/** What an <a> needs for a link. Other sites open in the same tab unless the owner chose otherwise. */
export function linkProps(store: Parameters<typeof hrefFor>[0], link: LinkRef | null): { href?: string; target?: "_blank"; rel?: "noopener" } {
  const href = hrefFor(store, link);
  if (!href) return {};
  return { href, ...(link?.kind === "url" && link.newTab && { target: "_blank", rel: "noopener" }) };
}

/** Whether a link leads to the page the visitor is on. Every page of a collection counts as the collection. */
export function isCurrent(store: Pick<StoreData, "locale" | "pages" | "products" | "collections" | "current">, link: LinkRef): boolean {
  const { pageId, productId, collectionId, path } = store.current;
  if (!pageId && !productId && !collectionId && !path) return false;
  return hrefFor(store, link) === otherLanguageHref({ ...store, current: { ...store.current, page: 1 } }, store.locale);
}

/** The page the visitor is on, in another language. */
export function otherLanguageHref(store: Pick<StoreData, "pages" | "products" | "collections" | "current">, locale: Locale): string {
  const { productId, collectionId, page: number = 1, path } = store.current;
  if (path) return addressIn(locale, path);
  if (productId) return hrefFor({ ...store, locale }, { kind: "product", productId }) ?? addressIn(locale);
  if (collectionId) {
    const href = hrefFor({ ...store, locale }, { kind: "collection", collectionId });
    return href ? collectionPageHref(href, number) : addressIn(locale);
  }
  const page = store.pages.find(({ id }) => id === store.current.pageId);
  return addressIn(locale, page?.slug ?? "");
}

export const imageUrl = (store: Pick<StoreData, "imageUrls">, image: ImageRef): string => store.imageUrls[image.src] ?? image.src;
