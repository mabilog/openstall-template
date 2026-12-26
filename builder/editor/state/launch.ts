import { TEMPLATE_PAGES, templateOf } from "@/builder/content/files";
import type { Content, Item } from "@/builder/content/schemas";
import { walkItems } from "@/builder/content/walk";
import { definitions as known } from "@/builder/store/definitions";
import { isHiddenEverywhere } from "@/builder/store/item";
import type { AnyItemDefinition } from "@/builder/store/item-definition";
import type { EditorText } from "../messages/use-editor-text";
import { eachText } from "./translations";

/** How the starting texts begin that must not reach shoppers: those of the legal pages, and of a new testimonial. */
const PLACEHOLDERS = ["Replace before launch", "À remplacer avant le lancement", "Replace with a real customer quote", "Remplacez par une vraie citation"];

/** How many main titles (H1) a page shows. One is right. */
export function titleCount(modules: Item[]): number {
  const hidden = new Set<string>();
  let count = 0;
  walkItems(modules, (item, { parent }) => {
    if ((parent && hidden.has(parent.props.id)) || isHiddenEverywhere(item.props.visibility)) return void hidden.add(item.props.id);
    if (known[item.type]?.drawsTitle || (item.type === "Heading" && item.props.level === "h1")) count++;
  });
  return count;
}

export type LaunchItem = { kind: "text"; place: string; pageId: string | null } | { kind: "noTitle" | "manyTitles"; pageId: string };

/** What to look at before the store opens: starting texts that are still there, and pages without exactly one main title. */
export function launchList(content: Content, t: EditorText, definitions: Record<string, AnyItemDefinition<string>>): LaunchItem[] {
  const found: LaunchItem[] = [];
  eachText(content, t, definitions, (value, place, pageId) => {
    if (Object.values(value).some((text) => PLACEHOLDERS.some((start) => text.includes(start)))) found.push({ kind: "text", place, pageId });
  });
  const pages = [
    ...Object.values(content.pages).map(({ id, modules }) => ({ pageId: id, modules })),
    ...TEMPLATE_PAGES.map((pageId) => ({ pageId, modules: content.templates[templateOf(pageId)!]?.modules ?? [] })),
  ];
  for (const { pageId, modules } of pages) {
    const count = titleCount(modules);
    if (count !== 1) found.push({ kind: count === 0 ? "noTitle" : "manyTitles", pageId });
  }
  return found;
}
