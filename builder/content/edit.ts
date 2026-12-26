import { blockDefinitions, definitions, moduleDefinitions, modulesFor } from "@/builder/store/definitions";
import { parseContent, type Files } from "./parse";
import type { RootProps } from "./puck-data";
import { itemSchema, type Content, type Item } from "./schemas";
import { mapItems, slotsOf, walkItems } from "./walk";
import { itemLists } from "./check";

/** A copy with new IDs throughout and no locks. */
export function copyItem(item: Item): Item {
  const [copy] = mapItems([structuredClone(item)], (inner) => {
    const { locks: _locks, ...props } = inner.props;
    return { ...inner, props: { ...props, id: `${inner.type.replace(/[^A-Za-z0-9]/g, "").slice(0, 27) || "Item"}-${crypto.randomUUID()}` } };
  });
  return copy!;
}

/** Copied data comes from browser storage, so it is checked like any other input. */
export function readCopied(text: string | null): Item | null {
  try {
    const item = itemSchema.parse(JSON.parse(text ?? ""));
    let isValid = item.type in definitions;
    walkItems([item], (inner) => (isValid &&= itemSchema.safeParse(inner).success));
    return isValid ? item : null;
  } catch {
    return null;
  }
}

export type PasteResult = { root: RootProps; id: string } | { refused: "module" | "block" | "single"; type: string; into?: string };

/**
 * Pastes after the selected item. A module goes after the selected module, or
 * at the end, and one above the header goes first; a block goes after the selected block, or into the selected
 * module's first slot that takes it. `path` is the file being edited.
 */
export function pasteAfter(root: RootProps, copied: Item, selectedId: string | null, path = ""): PasteResult {
  const item = copyItem(copied);
  const id = item.props.id;
  const insert = (items: Item[], index: number) => [...items.slice(0, index), item, ...items.slice(index)];

  const top = moduleDefinitions[item.type];
  if (top) {
    if (top.required || (top.template && top.template !== path)) return { refused: "single", type: item.type };
    const area = top.area ?? "modules";
    let after = area === "before" ? 0 : root[area].length;
    root[area].forEach((module, index) => walkItems([module], ({ props }) => void (props.id === selectedId && (after = index + 1))));
    return { root: { ...root, [area]: insert(root[area], after) }, id };
  }

  const accepts = (parent: Item, slot: string) => {
    const setting = definitions[parent.type]?.content[slot];
    return setting?.type === "slot" && setting.allow.includes(item.type);
  };
  let refusedBy: string | undefined;
  let done = false;
  const change = (parent: Item): Item => {
    if (done) return parent;
    for (const [slot, items] of slotsOf(parent)) {
      const at = items.findIndex(({ props }) => props.id === selectedId);
      const isParent = parent.props.id === selectedId;
      if (at < 0 && !isParent) continue;
      if (!accepts(parent, slot)) {
        refusedBy = parent.type;
        continue;
      }
      done = true;
      return { ...parent, props: { ...parent.props, [slot]: insert(items, isParent ? items.length : at + 1) } };
    }
    if (parent.props.id === selectedId && !done) refusedBy = parent.type;
    return parent;
  };
  const next = { ...root, before: mapItems(root.before, change), modules: mapItems(root.modules, change), after: mapItems(root.after, change) };
  if (done) return { root: next, id };
  return { refused: refusedBy ? "block" : "module", type: item.type, into: refusedBy };
}

/** A new item with its starting settings, as if it had been dragged in. */
export function newItem(type: string): Item {
  const definition = definitions[type]!;
  const { defaults, textSize } = definition;
  const visibility = { desktop: true, tablet: true, mobile: true };
  // The blocks it starts with need an ID to be found. copyItem gives each a real one.
  const withIds = (value: unknown): unknown =>
    Array.isArray(value) ? value.map((entry) => (entry?.type && entry.props ? { ...entry, props: { ...Object.fromEntries(Object.entries(entry.props).map(([key, inner]) => [key, withIds(inner)])), id: "new" } } : entry)) : value;
  const settings = Object.fromEntries(Object.entries(structuredClone(defaults)).map(([key, value]) => [key, withIds(value)]));
  return { type, props: { ...settings, visibility, ...(textSize && { textSize }), id: "new" } };
}

/** What can be added to a file: its modules, and the blocks that one of them takes. */
export function addableTo(path: string): { modules: string[]; blocks: string[] } {
  const modules = modulesFor(undefined, path);
  const all = [...modules, ...modulesFor("before"), ...modulesFor("after")];
  const taken = new Set(all.flatMap((name) => Object.values(moduleDefinitions[name]!.content).flatMap((setting) => (setting.type === "slot" ? setting.allow : []))));
  return { modules: all.filter((name) => !moduleDefinitions[name]!.required), blocks: Object.keys(blockDefinitions).filter((name) => taken.has(name)) };
}

/** A page's address from its name: "Notre équipe" becomes "notre-equipe". */
export const slugFrom = (name: string) =>
  name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);

export function hasLocks(content: Content): boolean {
  return itemLists(content).some(({ items }) => items.some(({ props }) => props.locks));
}

export type Change = { path: string; id?: string; kind: "added" | "changed" | "removed"; name: string };

/** What differs, for people: products are listed one by one. */
export function listChanges(before: Files, after: Files, name: (path: string, files: Files) => string): Change[] {
  const paths = [...new Set([...Object.keys(before), ...Object.keys(after)])].filter((path) => before[path] !== after[path]).sort();
  return paths.flatMap((path): Change[] => {
    if (path === "content/products.json") {
      const [old, now] = [before, after].map((files) => new Map((parseContent(files).content?.products ?? []).map((product) => [product.id, product])));
      const changed = [...new Set([...old!.keys(), ...now!.keys()])]
        .filter((id) => JSON.stringify(old!.get(id)) !== JSON.stringify(now!.get(id)))
        .map((id): Change => {
          const product = now!.get(id) ?? old!.get(id)!;
          return { path, id, kind: !old!.has(id) ? "added" : !now!.has(id) ? "removed" : "changed", name: product.name.en || product.name.fr || id };
        });
      // Only the order is new.
      return changed.length > 0 ? changed : [{ path, kind: "changed", name: name(path, after) }];
    }
    const kind = before[path] === undefined ? "added" : after[path] === undefined ? "removed" : "changed";
    return [{ path, kind, name: name(path, kind === "removed" ? before : after) }];
  });
}
