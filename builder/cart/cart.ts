"use client";

import { useMemo, useSyncExternalStore } from "react";
import { isSameLine, parseCart, withLine, type CartLine, type StoredCart } from "./totals";

const CART_KEY = "openstall:cart";
const CHANGED = "openstall:cart-changed";

/** The cart when the browser refuses to store it. It lasts as long as this page. */
let unstored: string | null = null;

function read(): string {
  if (unstored !== null) return unstored;
  try {
    return localStorage.getItem(CART_KEY) ?? "";
  } catch {
    return "";
  }
}

/** Reads first, because another tab may have changed the cart a moment ago. */
export function changeCart(change: (lines: CartLine[]) => CartLine[]): CartLine[] {
  const lines = change(parseCart(read()));
  const text = JSON.stringify({ version: 1, lines } satisfies StoredCart);
  try {
    localStorage.setItem(CART_KEY, text);
    unstored = null;
  } catch {
    unstored = text;
  }
  window.dispatchEvent(new Event(CHANGED));
  return lines;
}

/** Returns how many of this variant are in the cart now. */
export function addToCart(added: CartLine): number {
  return changeCart((lines) => withLine(lines, added)).find((line) => isSameLine(line, added))!.quantity;
}

function subscribe(listener: () => void) {
  // The key is null when a tab clears everything.
  const isOurs = (event: StorageEvent) => (event.key === CART_KEY || event.key === null) && listener();
  window.addEventListener(CHANGED, listener);
  window.addEventListener("storage", isOurs);
  // Back can show this page as it was before the cart changed.
  window.addEventListener("pageshow", listener);
  return () => {
    window.removeEventListener(CHANGED, listener);
    window.removeEventListener("storage", isOurs);
    window.removeEventListener("pageshow", listener);
  };
}

/** The cart, the same in every tab. null while the page is still being prepared, and on the server. */
export function useCart(): CartLine[] | null {
  const text = useSyncExternalStore(subscribe, read, () => null);
  return useMemo(() => (text === null ? null : parseCart(text)), [text]);
}

/** The number of items, for a link to the cart. null while it is not known. */
export function useCartCount(): number | null {
  return useCart()?.reduce((sum, { quantity }) => sum + quantity, 0) ?? null;
}
