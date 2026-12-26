import type { Item } from "@/builder/content/schemas";
import { settingsOf, walkItems } from "@/builder/content/walk";
import { definitions } from "./definitions";
import { isHiddenEverywhere } from "./item";
import type { StoreData } from "./store-data";

/** What a block cannot see for itself: where it stands among the shown blocks of its module, and that module's settings. */
export type Place = { type: string; index: number; count: number; settings: Record<string, unknown> };

/** Facts about a page's own modules, for `store.places` and `store.firstPhoto`. */
export function pageFacts(modules: Item[]): Required<Pick<StoreData, "places" | "firstPhoto">> {
  const places: Record<string, Place> = {};
  const counts = new Map<string, number>();
  const hidden = new Set<string>();
  let firstPhoto = "";
  const keyOf = (parent: Item, slot: string) => `${parent.props.id} ${slot}`;
  walkItems(modules, (item, { parent, slot }) => {
    const { id, visibility } = item.props;
    if ((parent && hidden.has(parent.props.id)) || isHiddenEverywhere(visibility)) return void hidden.add(id);
    if (!firstPhoto && (definitions[item.type]?.showsPhotos || settingsOf(item).some(({ setting, value }) => (setting.type === "image" || setting.type === "video") && value))) firstPhoto = id;
    if (!parent) return;
    const index = counts.get(keyOf(parent, slot)) ?? 0;
    counts.set(keyOf(parent, slot), index + 1);
    places[id] = { type: parent.type, index, count: 0, settings: { ...definitions[parent.type]?.defaults, ...parent.props } };
  });
  walkItems(modules, (item, { parent, slot }) => {
    const place = places[item.props.id];
    if (place && parent) place.count = counts.get(keyOf(parent, slot))!;
  });
  return { places, firstPhoto };
}
