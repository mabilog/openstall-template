"use client";

import { allLinks } from "@/builder/content/check";
import { serialize } from "@/builder/content/files";
import { REVIEWS } from "@/builder/content/reviews";
import type { Collection, Content, LinkRef, Product, Review } from "@/builder/content/schemas";
import { useDefinitions, useEditorText } from "../messages/use-editor-text";
import { useFileName } from "./content";
import { editor, filesOf, getEditorState, useEditorState } from "./store";

const PRODUCTS = "content/products.json";
const COLLECTIONS = "content/collections.json";
const read = <T>(path: string) => JSON.parse(filesOf(getEditorState())[path]!) as T;

/** Changes the products in the draft. `change` gets the newest ones, since a photo can take a while to be ready. */
export function changeProducts(change: (now: Product[]) => Product[]): void {
  editor.setFiles({ [PRODUCTS]: serialize({ schemaVersion: 1, products: change(read<{ products: Product[] }>(PRODUCTS).products) }) });
}

export function changeCollections(change: (now: Collection[]) => Collection[]): void {
  editor.setFiles({ [COLLECTIONS]: serialize({ schemaVersion: 1, collections: change(read<{ collections: Collection[] }>(COLLECTIONS).collections) }) });
}

/** The file is missing until the first review is approved. */
const draftReviews = (): Review[] => (filesOf(getEditorState())[REVIEWS] ? read<{ reviews: Review[] }>(REVIEWS).reviews : []);

/** Reviews can be added and taken away. The server refuses any other change. */
export function changeReviews(change: (now: Review[]) => Review[]): void {
  editor.setFiles({ [REVIEWS]: serialize({ schemaVersion: 1, reviews: change(draftReviews()) }) });
}

export const savedProducts = (): Product[] => (JSON.parse(getEditorState().saved!.files[PRODUCTS]!) as { products: Product[] }).products;

/** The name of what is being typed in a product, for the editor's list of unfinished text. */
export const typingKey = (product: Product, box: string) => `${PRODUCTS} ${product.id} ${box}`;
export function forgetTyping(product: Pick<Product, "id">): void {
  for (const key of Object.keys(getEditorState().unfinished)) if (key.startsWith(`${PRODUCTS} ${product.id} `)) editor.setUnfinished(key, null);
}

/** Every place that links to something, in words, for the question before deleting it. */
export function useLinkPlaces(): (content: Content, leadsHere: (link: LinkRef) => boolean) => string[] {
  const t = useEditorText();
  const fileName = useFileName();
  const definitions = useDefinitions();
  const state = useEditorState();
  return (content, leadsHere) =>
    allLinks(content).flatMap(({ path, place, link }) => {
      if (place.kind === "redirect" || !leadsHere(link)) return [];
      return place.kind === "menu" ? t("place.menu", { name: place.name }) : t("place.item", { name: definitions[place.type]?.label ?? place.type, page: fileName(path, filesOf(state)) });
    });
}
