import { itemLists } from "./check";
import type { Content, Item } from "./schemas";

type Placed = { item: Item; path: string; area: string };

const topModules = (content: Content): Placed[] =>
  itemLists(content).flatMap(({ path, area, items }) => items.map((item) => ({ item, path, area })));

const same = (a: unknown, b: unknown): boolean => canonical(a) === canonical(b);
const canonical = (value: unknown): string =>
  JSON.stringify(value, (_, entry: unknown) =>
    entry && typeof entry === "object" && !Array.isArray(entry)
      ? Object.fromEntries(Object.entries(entry).sort(([a], [b]) => (a < b ? -1 : 1)))
      : entry,
  ) ?? "";

/** What an owner changed although a developer locked it. Both sides come from the server. */
export function findLockViolations(before: Content, after: Content): { path: string; message: string }[] {
  const found: { path: string; message: string }[] = [];
  const later = new Map(topModules(after).map((placed) => [placed.item.props.id, placed]));
  const earlier = new Map(topModules(before).map((placed) => [placed.item.props.id, placed]));

  for (const [id, { item, path }] of later) {
    if (!same(item.props.locks, earlier.get(id)?.item.props.locks)) found.push({ path, message: `${id}: only a developer can change locks` });
  }
  for (const [id, { item, path, area }] of earlier) {
    const { locks } = item.props;
    if (!locks) continue;
    const now = later.get(id);
    if (locks.position) {
      if (!now || now.path !== path || now.area !== area) found.push({ path, message: `${id}: its place is locked` });
      else if (!same(now.item.props.visibility, item.props.visibility)) found.push({ path, message: `${id}: it cannot be hidden or shown` });
      // One line of it can hide the module.
      else if (!same(now.item.props.css, item.props.css)) found.push({ path, message: `${id}: its custom CSS is locked with its place` });
    }
    if (!now || !locks.settings) continue;
    const changed = Object.keys({ ...item.props, ...now.item.props }).filter((name) => name !== "locks" && !same(item.props[name], now.item.props[name]));
    const locked = locks.settings;
    const broken = locked === true ? changed : changed.filter((name) => locked.includes(name));
    if (broken.length > 0) found.push({ path, message: `${id}: ${broken.join(", ")} is locked` });
  }

  const order = (modules: Map<string, Placed>) =>
    [...modules.values()].filter(({ item }) => earlier.get(item.props.id)?.item.props.locks?.position).map(({ item, path }) => `${path} ${item.props.id}`);
  const was = order(earlier).filter((entry) => order(later).includes(entry));
  const is = order(later).filter((entry) => was.includes(entry));
  if (!same(was, is)) found.push({ path: "content", message: "the order of the locked modules cannot change" });
  return found;
}
