import type { SiteFile } from "@/builder/content/schemas";
import type { Currency } from "./products";

export type Country = SiteFile["countries"]["default"];
export const CURRENCY_OF: Record<Country, Currency> = { CA: "CAD", US: "USD" };
export const COUNTRIES = Object.keys(CURRENCY_OF) as Country[];
export const COUNTRY_KEY = "openstall:country";

/**
 * Runs in <head>, before anything is drawn. Store pages are the same for everyone, so this is the first moment the
 * shopper's own country is known. Without a saved country, or with storage blocked, the default shows.
 */
export const countryScript = `try{var c=localStorage.getItem("${COUNTRY_KEY}");if(c==="CA"||c==="US")document.documentElement.dataset.country=c}catch(e){}`;

/** Shows one currency: that of `data-country` on <html>, else the default country's. !important, because two prices at once are never right. */
export const countryCss = (site: Pick<SiteFile, "countries">): string =>
  COUNTRIES.map((country) => {
    const roots = [`:root[data-country="${country}"]`, ...(country === site.countries.default ? [":root:not([data-country])"] : [])];
    return `${roots.map((root) => `${root} [data-currency]:not([data-currency="${CURRENCY_OF[country]}"])`).join(", ")} { display: none !important; }`;
  }).join("\n");
