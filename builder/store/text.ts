import type { StoreData } from "./store-data";

/** This file is part of what shoppers download, so it must not import the content format. */

/** Fixed store text, with values put in its {slots}. */
export function t(store: Pick<StoreData, "text">, key: string, values: Record<string, string | number> = {}): string {
  return (store.text[key] ?? key).replace(/\{(\w+)\}/g, (slot, name: string) => String(values[name] ?? slot));
}

/** The part of the store that a "use client" component needs to draw text and prices. `places` are the starts of the text keys it uses. */
export type ClientStore = Pick<StoreData, "locale" | "text">;
export const forClient = (store: ClientStore, ...places: string[]): ClientStore => ({
  locale: store.locale,
  text: Object.fromEntries(Object.entries(store.text).filter(([key]) => places.includes(key.split(".")[0]!))),
});
