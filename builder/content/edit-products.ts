import { slugFrom } from "./edit";
import type { Collection, Locale, Localized, Product } from "./schemas";

/** What the Products and Collections screens do to the data. No function changes what it is given. */

type Option = Product["options"][number];
type Variant = Product["variants"][number];

export const newId = (kind: string) => `${kind}-${crypto.randomUUID().slice(0, 8)}`;
const noPrice = () => ({ CAD: null, USD: null });
const noSeo = () => ({ title: {}, description: {}, image: null });

/** "18", "18.00" and "18,00" are 1800. null when empty, undefined when it is not a price. */
export function parsePrice(text: string): number | null | undefined {
  const typed = text.replace(/[\s$]/g, "");
  if (typed === "") return null;
  const [, whole, part = ""] = /^(\d{1,7})(?:[.,](\d{1,2}))?$/.exec(typed) ?? [];
  return whole === undefined ? undefined : Number(whole + part.padEnd(2, "0"));
}

/** The way back, for the box a price is typed in. */
export const priceText = (cents: number | null, language: string): string =>
  cents === null ? "" : `${Math.floor(cents / 100)}${language === "fr" ? "," : "."}${String(cents % 100).padStart(2, "0")}`;

/** An address no other one of its kind has. */
export function freeSlug(name: string, taken: { slug: string }[], fallback: string): string {
  const base = slugFrom(name) || fallback;
  const isTaken = (slug: string) => taken.some((entry) => entry.slug === slug);
  let slug = base;
  for (let number = 2; isTaken(slug); number++) slug = `${base}-${number}`;
  return slug;
}

export function newProduct(name: string, language: Locale, taken: Product[]): Product {
  return {
    id: newId("product"), slug: freeSlug(name, taken, "product"), status: "draft", publishedAt: null, name: { [language]: name }, summary: {}, description: {}, photos: [], options: [],
    variants: [{ id: newId("variant"), choice: {}, sku: "", available: true, price: noPrice(), compareAt: noPrice() }], details: [], badge: null, seo: noSeo(),
  };
}

export const newCollection = (title: string, language: Locale, taken: Collection[]): Collection => ({
  id: newId("collection"), slug: freeSlug(title, taken, "collection"), title: { [language]: title }, description: {}, image: null, productIds: [], seo: noSeo(),
});

export function copyProduct(product: Product, name: Localized, taken: Product[]): Product {
  const copy = structuredClone(product);
  return {
    ...copy, id: newId("product"), slug: freeSlug(product.slug, taken, "product"), name, status: "draft", publishedAt: null,
    variants: copy.variants.map((variant) => ({ ...variant, id: newId("variant") })),
  };
}

/** The day it first went on sale is set once, so hiding a product and showing it again does not make it new. */
export const withStatus = (product: Product, status: Product["status"], now = new Date()): Product => ({
  ...product, status, publishedAt: product.publishedAt ?? (status === "active" ? now.toISOString() : null),
});

/** New options, with one variant for each combination. One that still exists keeps its ID, prices and SKU. */
export function withOptions(product: Product, options: Option[]): Product {
  const choices = options.reduce<Record<string, string>[]>((all, { id, values }) => all.flatMap((choice) => values.map((value) => ({ ...choice, [id]: value.id }))), [{}]);
  const used = new Set<string>();
  const variants = choices.map((choice): Variant => {
    // An option that was added or removed is not compared, so its variants take the price they had.
    const old = product.variants.find((variant) => Object.entries(variant.choice).every(([option, value]) => choice[option] === undefined || choice[option] === value));
    if (!old) return { id: newId("variant"), choice, sku: "", available: true, price: noPrice(), compareAt: noPrice() };
    const isCopy = used.has(old.id);
    used.add(old.id);
    return { ...old, choice, ...(isCopy && { id: newId("variant"), sku: "" }) };
  });
  return { ...product, options, variants };
}

/** New photos. A variant follows its photo when that one is replaced, and forgets it when it is removed. */
export function withPhotos(product: Product, photos: Product["photos"]): Product {
  const isReplaced = photos.length === product.photos.length;
  const variants = product.variants.map(({ photo, ...variant }) => {
    if (photo === undefined || photos.some(({ src }) => src === photo)) return photo === undefined ? variant : { ...variant, photo };
    const next = isReplaced ? photos[product.photos.findIndex(({ src }) => src === photo)]?.src : undefined;
    return next ? { ...variant, photo: next } : variant;
  });
  return { ...product, photos, variants };
}

/** The variants a change of options would delete. */
export const lostVariants = (before: Product, after: Product): Variant[] => before.variants.filter(({ id }) => !after.variants.some((variant) => variant.id === id));

/** Puts one product back as it was saved, and leaves the others and their order alone. A new one goes away. */
export function restoreProduct(saved: Product[], now: Product[], id: string): Product[] {
  const old = saved.find((product) => product.id === id);
  if (!old) return now.filter((product) => product.id !== id);
  if (now.some((product) => product.id === id)) return now.map((product) => (product.id === id ? old : product));
  const at = saved.indexOf(old);
  return [...now.slice(0, at), old, ...now.slice(at)];
}

export function moved<T>(list: T[], from: number, step: -1 | 1): T[] {
  const to = from + step;
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  [next[from], next[to]] = [next[to]!, next[from]!];
  return next;
}
