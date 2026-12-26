import { priceFor, type Currency, type Variant } from "@/builder/store/products";

/** Ordinary functions, for the browser and for the server. Prices are whole cents and always come from the catalogue. */

/** Nothing else is stored: no names and no prices. */
export type StoredCart = { version: 1; lines: CartLine[] };
export type CartLine = { productId: string; variantId: string; quantity: number };
/** The most of one variant. */
export const MOST = 99;

export type CartTotals = {
  lines: (CartLine & { unit: number; total: number })[];
  problems: { productId: string; variantId: string; reason: "missing" | "unavailable" | "no-price" }[];
  subtotal: number;
  shipping: number;
  /** null when already free or never free. */
  untilFree: number | null;
  total: number;
};

export const isSameLine = (a: Omit<CartLine, "quantity">, b: Omit<CartLine, "quantity">) => a.productId === b.productId && a.variantId === b.variantId;

/** With more of one variant: a line of its own, or a higher quantity, up to the most. */
export function withLine(lines: CartLine[], added: CartLine): CartLine[] {
  const has = lines.some((line) => isSameLine(line, added));
  return has ? lines.map((line) => (isSameLine(line, added) ? { ...line, quantity: Math.min(MOST, line.quantity + added.quantity) } : line)) : [...lines, added];
}

/** Anyone can change what the browser keeps. Bad lines are ignored and good ones kept. */
export function parseCart(text: string): CartLine[] {
  let stored: unknown;
  try {
    stored = JSON.parse(text);
  } catch {
    return [];
  }
  const { version, lines } = (stored ?? {}) as { version?: unknown; lines?: unknown };
  if (version !== 1 || !Array.isArray(lines)) return [];
  return (lines as unknown[]).reduce<CartLine[]>((good, line) => {
    const { productId, variantId, quantity } = (line ?? {}) as Record<string, unknown>;
    const isGood = typeof productId === "string" && typeof variantId === "string" && Number.isInteger(quantity) && (quantity as number) >= 1 && (quantity as number) <= MOST;
    return isGood ? withLine(good, { productId, variantId, quantity: quantity as number }) : good;
  }, []);
}

export function cartTotals({ lines, products, currency, shipping: { flat, freeFrom } }: {
  lines: CartLine[];
  products: { id: string; variants: Variant[] }[];
  currency: Currency;
  shipping: { flat: number; freeFrom: number | null };
}): CartTotals {
  const good: CartTotals["lines"] = [];
  const problems: CartTotals["problems"] = [];
  for (const { productId, variantId, quantity } of lines) {
    const variant = products.find(({ id }) => id === productId)?.variants.find(({ id }) => id === variantId);
    const unit = variant ? priceFor(variant, currency) : null;
    if (!variant) problems.push({ productId, variantId, reason: "missing" });
    else if (!variant.available) problems.push({ productId, variantId, reason: "unavailable" });
    else if (unit === null) problems.push({ productId, variantId, reason: "no-price" });
    else good.push({ productId, variantId, quantity, unit, total: unit * quantity });
  }
  const subtotal = good.reduce((sum, { total }) => sum + total, 0);
  const isFree = good.length === 0 || (freeFrom !== null && subtotal >= freeFrom);
  const shipping = isFree ? 0 : flat;
  return { lines: good, problems, subtotal, shipping, untilFree: isFree || freeFrom === null ? null : freeFrom - subtotal, total: subtotal + shipping };
}
