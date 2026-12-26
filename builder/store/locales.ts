import { LANGUAGES, type Locale, type SiteFile } from "@/builder/content/schemas";

/**
 * The languages a store shows, and its default. A default that is switched off
 * falls back to the first language that is on, so an address always has a home.
 */
export function storeLocales(site: Pick<SiteFile, "languages">): { locales: Locale[]; defaultLocale: Locale } {
  const { enabled, default: wanted } = site.languages;
  return { locales: enabled, defaultLocale: enabled.includes(wanted) ? wanted : (enabled[0] ?? wanted) };
}

/** The language a web address names, when the store shows it; otherwise null. */
export function localeOf(site: Pick<SiteFile, "languages">, value: string): Locale | null {
  return (storeLocales(site).locales as string[]).includes(value) ? (value as Locale) : null;
}

/**
 * An address whose first part is a language that is switched off goes to the default language,
 * keeping the rest of the path: "/fr/shipping" becomes "/en/shipping". Null when no move is needed.
 */
export function offLanguageTarget(pathname: string, locales: Locale[], defaultLocale: Locale): string | null {
  const first = pathname.split("/")[1] ?? "";
  if (!(LANGUAGES as readonly string[]).includes(first) || locales.includes(first as Locale)) return null;
  return `/${defaultLocale}${pathname.slice(1 + first.length)}`;
}
