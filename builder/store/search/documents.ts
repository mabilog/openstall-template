import type { Content, Localized } from "@/builder/content/schemas";
import { settingsOf, walkItems } from "@/builder/content/walk";
import { localize, type StoreData } from "../store-data";
import type { SearchDocument } from "./engine";

const ENTITIES: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&nbsp;": " " };
const plain = (html: string) => html.replace(/<[^>]*>/g, " ").replace(/&(?:amp|lt|gt|quot|#39|nbsp);/g, (entity) => ENTITIES[entity]!).replace(/\s+/g, " ").trim();

/**
 * Everything that can be found, in the visitor's language: IDs and text only. `store` has no drafts. The templates
 * and the cart are not pages, so they are not in it. For the build, and for the editor with the draft.
 */
export function searchDocuments(content: Pick<Content, "pages">, store: StoreData): SearchDocument[] {
  const text = (...values: (Localized | null | undefined)[]) => values.map((value) => plain(localize(store, value ?? undefined))).filter(Boolean).join(" ");
  const documents: SearchDocument[] = [
    ...store.products.map(({ id, name, badge, variants, options, summary, details, description }) => ({
      id: `product:${id}`,
      name: text(name),
      badge: text(badge),
      sku: variants.map(({ sku }) => sku).join(" "),
      options: text(...options.flatMap(({ values }) => values.map(({ label }) => label))),
      summary: text(summary),
      details: text(...details.flatMap(({ title, body }) => [title, body])),
      text: text(description),
    })),
    ...store.collections.map(({ id, title, description }) => ({ id: `collection:${id}`, name: text(title), text: text(description) })),
    ...Object.values(content.pages).filter(({ hidden }) => !hidden).map(({ id, title, modules }) => {
      const found: string[] = [];
      walkItems(modules, (item) => {
        for (const { setting, value } of settingsOf(item)) if (setting.type === "localizedText" || setting.type === "richText") found.push(text(value as Localized));
      });
      return { id: `page:${id}`, name: text(title), text: found.filter(Boolean).join(" ") };
    }),
  ];
  // Empty fields would only make the file longer.
  return documents.map((document) => Object.fromEntries(Object.entries(document).filter(([, value]) => value)) as SearchDocument).map((document) => ({ ...document, name: document.name ?? "" }));
}
