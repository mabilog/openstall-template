import { blocks, modules } from "@/registry";
import type { AnyItemDefinition } from "./item-definition";

export const moduleDefinitions = modules as unknown as Record<string, AnyItemDefinition>;
export const blockDefinitions = blocks as unknown as Record<string, AnyItemDefinition>;
export const definitions: Record<string, AnyItemDefinition | undefined> = { ...moduleDefinitions, ...blockDefinitions };

/** `path` is the file being edited. Some modules belong to one template. */
export const modulesFor = (area?: "before" | "after", path?: string) =>
  Object.keys(moduleDefinitions).filter((name) => {
    const { area: own, template } = moduleDefinitions[name]!;
    return own === area && (!template || template === path);
  });

/** Slots the module does not draw at its current settings, with their place among all its slots. */
export function unusedSlots(item: { type: string; props: Record<string, unknown> }) {
  const slots = Object.entries(definitions[item.type]?.content ?? {}).flatMap(([name, setting]) => (setting.type === "slot" ? [{ name, ...setting }] : []));
  return slots.flatMap(({ name, label, shownFrom }, index) => {
    if (!shownFrom || Number(item.props[shownFrom.setting]) >= shownFrom.value) return [];
    const items = item.props[name];
    return [{ name, label, fromEnd: slots.length - index, isEmpty: !Array.isArray(items) || items.length === 0 }];
  });
}
