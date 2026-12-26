import type { Data } from "@puckeditor/core";
import { templateOf } from "./files";
import type { Content, Item, LayoutFile, PageFile, TemplateFile } from "./schemas";

/** A page, or a template opened as one. */
export const pageAt = (content: Content, id: string): PageFile | TemplateFile | undefined => content.templates[templateOf(id) ?? ""] ?? content.pages[id];

/** The page's settings and three slots, as Puck's root holds them. */
export type RootProps = Pick<PageFile, "title" | "slug" | "seo" | "hidden" | "modules"> & Pick<LayoutFile, "before" | "after">;

export function toPuck(page: PageFile | TemplateFile, layout: LayoutFile): Data {
  const own = "title" in page ? { title: page.title, slug: page.slug, seo: page.seo, ...(page.hidden && { hidden: page.hidden }) } : {};
  const props = { ...own, before: layout.before, modules: page.modules, after: layout.after };
  return { content: [], root: { props: props as unknown as Data["root"]["props"] } };
}

export function fromPuck(data: Data, id: string): { page: PageFile | TemplateFile; layout: LayoutFile } {
  if (data.content.length > 0) throw new Error("Something was dropped outside the page. This is a bug; undo and report it.");
  const { title, slug, seo, hidden, before, modules, after } = data.root.props as unknown as RootProps;
  const template = templateOf(id);
  return {
    page: template ? { schemaVersion: 3, id: template, modules } : { schemaVersion: 1, id, slug, title, seo, ...(hidden && { hidden }), modules },
    layout: { schemaVersion: 2, before, after },
  };
}

/** For the store: leaves out items this project has no code for. */
export function onlyKnown(items: Item[], isKnown: (type: string) => boolean): Item[] {
  return items.filter((item) => isKnown(item.type));
}
