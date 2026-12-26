import type { Content, Locale, Localized } from "@/builder/content/schemas";
import { TEMPLATE_PAGES, templateOf } from "@/builder/content/files";
import { slotsOf, walkItems } from "@/builder/content/walk";
import { defaultText } from "@/builder/store/default-text";
import type { AnyItemDefinition } from "@/builder/store/item-definition";
import { hasText } from "@/builder/store/store-data";
import type { EditorText, MessageKey } from "../messages/use-editor-text";

/** One text that exists, but not in a language the store shows. */
export type MissingText = {
  language: Locale;
  /** For people: where the text is, such as "Home · Hero · Text". */
  place: string;
  /** The page to open for it, or null when it is not on a page (products, fixed text). */
  pageId: string | null;
};

/** The shown languages without a text that some language does have. */
export const missingIn = (value: Localized, shown: Locale[]): Locale[] =>
  Object.values(value).some(hasText) ? shown.filter((language) => !hasText(value[language])) : [];

/** What a stored field is called, for fields that no module describes. */
const FIELDS: Record<string, MessageKey> = {
  name: "field.name", title: "field.title", summary: "field.summary", description: "field.description",
  label: "field.label", body: "field.body", badge: "field.badge", alt: "field.alt",
};

/** Every text in the store that a shown language lacks, in the order of the site. */
export function missingTranslations(content: Content, shown: Locale[], t: EditorText, definitions: Record<string, AnyItemDefinition<string>>): MissingText[] {
  const found: MissingText[] = [];
  eachText(content, t, definitions, (value, place, pageId) => {
    for (const language of missingIn(value, shown)) found.push({ language, place, pageId });
  });
  return found;
}

/** Visits every text of the store, with the place it is in and the page to open for it. */
export function eachText(content: Content, t: EditorText, definitions: Record<string, AnyItemDefinition<string>>, visit: (value: Localized, place: string, pageId: string | null) => void): void {
  const check = (value: Localized, place: string[], pageId: string | null) => visit(value, place.join(" · "), pageId);
  /** Looks through a stored value, however deep: photo descriptions, menus, product options. */
  const search = (value: unknown, place: string[], pageId: string | null): void => {
    if (!value || typeof value !== "object") return;
    if (isLocalized(value)) return check(value, place, pageId);
    if ("decorative" in value && value.decorative) return;
    for (const [key, inner] of Object.entries(value)) {
      const field = FIELDS[key];
      search(inner, key === "seo" ? [...place, t("field.seo")] : field && isLocalized(inner) ? [...place, t(field)] : place, pageId);
    }
  };
  const items = (list: Parameters<typeof walkItems>[0], pageId: string | null, listName: string) =>
    walkItems(list, (item) => {
      const definition = definitions[item.type];
      const slots = new Set(slotsOf(item).map(([name]) => name));
      for (const [name, value] of Object.entries(item.props)) {
        const label = definition?.content[name]?.label ?? definition?.style?.[name]?.label ?? name;
        if (!slots.has(name)) search(value, [listName, definition?.label ?? item.type, label], pageId);
      }
    });
  const nameOf = (value: Localized, id: string) => Object.values(value).find(hasText) ?? id;

  for (const page of Object.values(content.pages)) {
    const name = nameOf(page.title, page.id);
    search({ title: page.title, seo: page.seo }, [name], page.id);
    items(page.modules, page.id, name);
  }
  items([...content.layout.before, ...content.layout.after], "home", t("area.every"));
  for (const template of Object.values(content.templates)) items(template.modules, TEMPLATE_PAGES.find((id) => templateOf(id) === template.id) ?? null, t(`file.template-${template.id as "product"}`));
  search(content.site.menus, [t("field.menu")], null);
  search(content.theme.logo, [t("theme")], null);
  for (const product of content.products) search(product, [t("file.products"), nameOf(product.name, product.id)], null);
  for (const collection of content.collections) search(collection, [t("file.collections"), nameOf(collection.title, collection.id)], null);

  // Fixed store text (such as "Add to cart") is kept by key, one list per language.
  for (const key of new Set(Object.values(content.text).flatMap((texts) => Object.keys(texts)))) {
    const own = (language: Locale) => (hasText(content.text[language][key]) ? content.text[language][key] : defaultText[language][key]);
    check({ en: own("en"), fr: own("fr") }, [t("file.text"), key], null);
  }
}

const isLocalized = (value: unknown): value is Localized => {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const entries = Object.entries(value);
  return entries.length > 0 && entries.every(([key, text]) => (key === "en" || key === "fr") && typeof text === "string");
};
