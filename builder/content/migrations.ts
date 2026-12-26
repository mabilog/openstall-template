import type { FileKind, Item } from "./schemas";
import { starterTemplates } from "./starter-templates";

export type Json = Record<string, unknown>;
/** Takes a file at version n and returns it at version n + 1. The number itself is raised for you. */
export type Migration = (file: Json) => Json;
export type Migrations = Partial<Record<FileKind, Migration[]>>;

/** Templates were empty in version 1, and "not found" still was in version 2. Each gets the module it now must have, and whatever the owner had stays under it. */
const fillTemplate: Migration = (file) => {
  const modules = file.modules as Item[];
  const missing = (starterTemplates[file.id as string]?.() ?? []).filter(({ type }) => !modules.some((module) => module.type === type));
  return { ...file, modules: [...missing, ...modules] };
};

/** The header and footer drew their own name and menus in version 1. Now each is a block, and the switchers go where a phone's menu is. */
const layoutBlocks: Migration = (file) => {
  const block = (type: string, id: string, settings: Json = {}): Item => ({ type, props: { id, visibility: { desktop: true, tablet: true, mobile: true }, ...settings } });
  const withBlocks = (type: string, change: (own: Item[]) => Json) => (item: Item): Item =>
    item.type === type ? { ...item, props: { ...item.props, ...change((item.props.blocks as Item[] | undefined) ?? []) } } : item;
  const isSwitcher = ({ type }: Item) => type === "LanguageSwitcher" || type === "CountrySwitcher";
  return {
    ...file,
    before: (file.before as Item[]).map(
      withBlocks("Header", (own) => ({
        logo: [block("Logo", "Logo-header")],
        panel: [block("Menu", "Menu-header", { menu: "main", look: "row" }), ...own.filter(isSwitcher)],
        blocks: [...own.filter((item) => !isSwitcher(item)), block("CartLink", "CartLink-header", { look: "icon" })],
      })),
    ),
    after: (file.after as Item[]).map(withBlocks("Footer", (own) => ({ blocks: [...own, block("Menu", "Menu-footer", { menu: "footer", look: "list" })] }))),
  };
};

/** Migrations in order, per file kind. Entry 0 goes from version 1 to 2. */
export const migrations: Migrations = { template: [fillTemplate, fillTemplate], layout: [layoutBlocks] };

export class NewerFormatError extends Error {}

export function migrate(kind: FileKind, file: Json, list: Migrations = migrations): Json {
  const steps = list[kind] ?? [];
  const newest = steps.length + 1;
  const from = file.schemaVersion;
  if (typeof from !== "number" || !Number.isInteger(from) || from < 1) throw new Error("has no valid schemaVersion");
  if (from > newest) throw new NewerFormatError(`uses format ${from}, but this builder knows only up to ${newest}`);
  let result = file;
  for (let version = from; version < newest; version++) {
    result = { ...steps[version - 1]!(result), schemaVersion: version + 1 };
  }
  return result;
}
