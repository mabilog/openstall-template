import type { Collection, Content, Locale, Product } from "@/builder/content/schemas";

/** Ordinary functions on product data, for modules, the cart and the server. Prices are whole cents. */

export type Currency = "CAD" | "USD";
export type Variant = Product["variants"][number];
export const SORT_ORDERS = ["relevant", "newest", "price-asc", "price-desc"] as const;
export type SortOrder = (typeof SORT_ORDERS)[number];

/** What the store may show: no drafts, and collections that list only what is there. */
export function productsOf(content: Pick<Content, "products" | "collections">): { products: Product[]; collections: Collection[] } {
  const products = content.products.filter(({ status }) => status === "active");
  const shown = new Set(products.map(({ id }) => id));
  return { products, collections: content.collections.map((collection) => ({ ...collection, productIds: collection.productIds.filter((id) => shown.has(id)) })) };
}

/** null when it is not for sale in that currency. */
export const priceFor = (variant: Variant, currency: Currency): number | null => variant.price[currency];

export const isBuyable = (variant: Variant, currency: Currency): boolean => variant.available && priceFor(variant, currency) !== null;

/** Lowest and highest price among the variants that can be bought, or null when there are none. */
export function priceRange(product: Pick<Product, "variants">, currency: Currency): { min: number; max: number } | null {
  const prices = product.variants.flatMap((variant) => (variant.available ? (priceFor(variant, currency) ?? []) : []));
  return prices.length > 0 ? { min: Math.min(...prices), max: Math.max(...prices) } : null;
}

/** The variant for one value of every option. A product without options has one variant, for `{}`. */
export const findVariant = (product: { options: { id: string }[]; variants: Variant[] }, choice: Record<string, string>): Variant | null =>
  product.variants.find((variant) => product.options.every(({ id }) => choice[id] !== undefined && variant.choice[id] === choice[id])) ?? null;

/** A sorted copy. Ties keep the order given, and what cannot be bought goes last in both price orders. */
export function sortProducts<T extends Pick<Product, "publishedAt" | "variants">>(products: T[], order: SortOrder, currency: Currency): T[] {
  if (order === "relevant") return [...products];
  const value = (product: T): number | null =>
    order === "newest" ? (product.publishedAt === null ? null : -Date.parse(product.publishedAt)) : (priceRange(product, currency)?.min ?? null);
  const direction = order === "price-desc" ? -1 : 1;
  return products
    .map((product) => ({ product, value: value(product) }))
    .sort((a, b) => (a.value === null || b.value === null ? Number(a.value === null) - Number(b.value === null) : (a.value - b.value) * direction))
    .map(({ product }) => product);
}

/**
 * "$18.00" in English and "18,00 $" in French, as written in Canada. The page says which currency it is. Not left to
 * Intl, whose spaces differ between browsers and the server.
 */
export function formatMoney(cents: number, _currency: Currency, locale: Locale): string {
  const [thousands, decimal] = locale === "fr" ? ["\u00a0", ","] : [",", "."];
  const amount = `${String(Math.floor(cents / 100)).replace(/\B(?=(\d{3})+$)/g, thousands)}${decimal}${String(cents % 100).padStart(2, "0")}`;
  return locale === "fr" ? `${amount}\u00a0$` : `$${amount}`;
}

/** What a price line says. `was` only when it is higher than `now`. */
export type Sale = { now: number; was: number | null; from: boolean };

export function variantSale(variant: Variant, currency: Currency): Sale | null {
  const now = priceFor(variant, currency);
  const was = variant.compareAt[currency];
  return now === null ? null : { now, was: was !== null && was > now ? was : null, from: false };
}

/** For a list of products: the cheapest variant that can be bought, or null when there is none. */
export function cardSale(product: Pick<Product, "variants">, currency: Currency): Sale | null {
  const range = priceRange(product, currency);
  const cheapest = range && product.variants.find((variant) => variant.available && priceFor(variant, currency) === range.min);
  return cheapest ? { ...variantSale(cheapest, currency)!, from: range.min !== range.max } : null;
}
