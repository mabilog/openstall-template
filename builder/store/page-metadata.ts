import type { Metadata } from "next";
import type { Content, ImageRef, Item, Localized } from "@/builder/content/schemas";
import { settingsOf, walkItems } from "@/builder/content/walk";
import { isHiddenEverywhere } from "./item";
import { storeLocales } from "./locales";
import { addressIn, hasText, localize, type StoreData } from "./store-data";

/** The most that search engines show of a description. */
const LONGEST = 160;

/** Formatted text as one plain line, cut between words. */
export function plainLine(html: string, longest = Infinity): string {
  const text = html.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();
  if (text.length <= longest) return text;
  const cut = text.slice(0, longest - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > longest / 2 ? cut.slice(0, space) : cut).trimEnd()}…`;
}

/** The first formatted text and the first photo that a page shows, for when the owner wrote no description and picked no photo. */
export function firstOf(modules: Item[]): { text?: Localized; image?: ImageRef } {
  const found: { text?: Localized; image?: ImageRef } = {};
  const hidden = new Set<string>();
  walkItems(modules, (item, { parent }) => {
    if ((parent && hidden.has(parent.props.id)) || isHiddenEverywhere(item.props.visibility)) return void hidden.add(item.props.id);
    for (const { setting, value } of settingsOf(item)) {
      if (setting.type === "richText" && Object.values((value ?? {}) as Localized).some(hasText)) found.text ??= value as Localized;
      if (setting.type === "image" && value) found.image ??= value as ImageRef;
    }
  });
  return found;
}

/**
 * The same page in the other languages, for search engines. A language is listed only when one of the `titles` is
 * written in it; the default is always listed.
 */
export function languageLinks(content: Pick<Content, "site">, path: string, titles: Localized[]): Record<string, string> {
  const { locales, defaultLocale } = storeLocales(content.site);
  const translated = locales.filter((language) => titles.some((title) => title[language]?.trim()));
  return { ...Object.fromEntries(translated.map((language) => [language, addressIn(language, path)])), "x-default": addressIn(defaultLocale, path) };
}

type Seo = { title: Localized; description: Localized; image: ImageRef | null };

/** What search engines and shared links show. What the owner left empty comes from the page itself, then from the store. */
export function pageMetadata({ content, store, path, seo, name, title, description, image }: {
  content: Pick<Content, "site">;
  store: StoreData;
  /** After the language, such as "products/ginger-snap". Its canonical address, without ?sort= or ?variant=. */
  path: string;
  seo: Seo;
  name: Localized;
  /** In place of the page's name and the store's. */
  title?: string;
  /** Tried in order. */
  description: (Localized | undefined)[];
  image?: ImageRef | null;
}): Metadata {
  const own = localize(store, seo.title);
  const full = title ?? `${own || localize(store, name)} | ${store.site.name}`;
  const text = [seo.description, ...description].map((value) => plainLine(localize(store, value), LONGEST)).find(Boolean) ?? full;
  const shown = seo.image ?? image ?? store.theme.logo.image;
  const canonical = addressIn(store.locale, path);
  return {
    title: full,
    description: text,
    alternates: { canonical, languages: languageLinks(content, path, [name, seo.title]) },
    openGraph: { type: "website", siteName: store.site.name, title: full, description: text, url: canonical, locale: store.locale === "fr" ? "fr_CA" : "en_CA", ...(shown && { images: [{ url: shown.src, width: shown.width, height: shown.height }] }) },
  };
}
