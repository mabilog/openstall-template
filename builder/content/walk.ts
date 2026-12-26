import { definitions } from "@/builder/store/definitions";
import type { Setting } from "@/builder/store/item-definition";
import type { Item } from "./schemas";

const looksLikeItem = (value: unknown): value is Item => {
  if (!value || typeof value !== "object") return false;
  const { type, props } = value as Partial<Item>;
  return typeof type === "string" && typeof props?.id === "string";
};

/** An item's slots. For an unknown type, a list made only of items is taken as a slot. */
export function slotsOf(item: Item): [name: string, items: Item[]][] {
  const known = definitions[item.type]?.content;
  return Object.entries(item.props).filter((entry): entry is [string, Item[]] => {
    const [name, value] = entry;
    if (!Array.isArray(value) || !value.every(looksLikeItem)) return false;
    return known ? known[name]?.type === "slot" : value.length > 0;
  });
}

export type Place = { parent: Item | null; slot: string; index: number };

/** Visits every item, parents first. */
export function walkItems(items: Item[], visit: (item: Item, place: Place) => void, parent: Item | null = null, slot = "modules"): void {
  items.forEach((item, index) => {
    visit(item, { parent, slot, index });
    for (const [name, inner] of slotsOf(item)) walkItems(inner, visit, item, name);
  });
}

/** A copy of the tree with every item changed by `change`, innermost first. */
export function mapItems(items: Item[], change: (item: Item) => Item): Item[] {
  return items.map((item) => {
    const slots = slotsOf(item).map(([name, inner]) => [name, mapItems(inner, change)]);
    return change({ ...item, props: { ...item.props, ...Object.fromEntries(slots) } });
  });
}

/** The item's own settings as its developer described them, with their values. */
export function settingsOf(item: Item): { name: string; setting: Setting; value: unknown }[] {
  const definition = definitions[item.type];
  if (!definition) return [];
  return Object.entries({ ...definition.content, ...definition.style }).map(([name, setting]) => ({
    name,
    setting,
    value: item.props[name],
  }));
}

/** The modules and blocks among these that this project has no code for. */
export function missingTypes(items: Item[]): string[] {
  const types = new Set<string>();
  walkItems(items, ({ type }) => void (definitions[type] ?? types.add(type)));
  return [...types].sort();
}
