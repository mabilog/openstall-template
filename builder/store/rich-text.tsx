import { cleanHtml } from "@/builder/content/html";
import type { Localized } from "@/builder/content/schemas";
import { localize, shownLanguage, type StoreData } from "./store-data";

/** Formatted text of a product or collection. Nothing when it is empty. */
export function RichText({ store, value, className, part }: { store: StoreData; value: Localized; className?: string; part?: string }) {
  const language = shownLanguage(store, value);
  if (!language) return null;
  return <div lang={language} data-part={part} className={className} dangerouslySetInnerHTML={{ __html: cleanHtml(localize(store, value)) }} />;
}
