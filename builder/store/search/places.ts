import { addressIn, hrefFor, localize, shownLanguage, type StoreData } from "../store-data";
import type { SearchSource } from "./use-search";

/** A collection or page as a result. The ID is that of its SearchDocument. */
export type FoundPlace = { id: string; name: string; lang?: string; href?: string };

export function searchPlaces(store: StoreData): FoundPlace[] {
  const place = (id: string, title: Parameters<typeof localize>[1], link: Parameters<typeof hrefFor>[1]): FoundPlace => ({
    id,
    name: localize(store, title),
    lang: shownLanguage(store, title) ?? undefined,
    href: hrefFor(store, link) ?? undefined,
  });
  return [
    ...store.collections.map(({ id, title }) => place(`collection:${id}`, title, { kind: "collection", collectionId: id })),
    ...store.pages.map(({ id, title }) => place(`page:${id}`, title, { kind: "page", pageId: id })),
  ];
}

export const searchAddress = (store: StoreData): string => addressIn(store.locale, "search");
export const searchSource = (store: StoreData): SearchSource => ({ url: addressIn(store.locale, "search-index.json"), documents: store.searchDocuments });
