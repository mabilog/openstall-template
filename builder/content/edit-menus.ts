import { moved } from "./edit-products";
import type { SiteFile } from "./schemas";

/** What the Menus screen does to a menu's links. No function changes what it is given. */

export type MenuLink = SiteFile["menus"][number]["links"][number];
export type Row = { link: MenuLink; depth: 0 | 1 };

/** The links as one list, top to bottom, the way the screen shows them. */
export const rowsOf = (links: MenuLink[]): Row[] =>
  links.flatMap((link): Row[] => [{ link, depth: 0 }, ...link.children.map((child): Row => ({ link: { ...child, children: [] }, depth: 1 }))]);

const asChild = ({ children: _none, ...link }: MenuLink) => link;

/** Applies a change to the list that holds the link: the menu itself, or one dropdown. */
export function changeList(links: MenuLink[], id: string, change: <T extends { id: string }>(list: T[], index: number) => T[]): MenuLink[] {
  const index = links.findIndex((link) => link.id === id);
  if (index >= 0) return change(links, index);
  return links.map((link) => {
    const at = link.children.findIndex((child) => child.id === id);
    return at < 0 ? link : { ...link, children: change(link.children, at) };
  });
}

export const moveLink = (links: MenuLink[], id: string, step: -1 | 1) => changeList(links, id, (list, index) => moved(list, index, step));
export const removeLink = (links: MenuLink[], id: string) => changeList(links, id, (list, index) => list.filter((_, at) => at !== index));
export const setLink = (links: MenuLink[], id: string, part: Partial<Pick<MenuLink, "label" | "link">>) =>
  changeList(links, id, (list, index) => list.map((link, at) => (at === index ? { ...link, ...part } : link)));

/** A link can go into the dropdown of the one above it, unless it has a dropdown of its own. */
export const canNest = (links: MenuLink[], id: string) => links.findIndex((link) => link.id === id && link.children.length === 0) > 0;

export function nestLink(links: MenuLink[], id: string): MenuLink[] {
  if (!canNest(links, id)) return links;
  const index = links.findIndex((link) => link.id === id);
  return links.flatMap((link, at) => (at === index - 1 ? { ...link, children: [...link.children, asChild(links[index]!)] } : at === index ? [] : link));
}

/** Takes a link out of its dropdown, to stand after it. */
export const unnestLink = (links: MenuLink[], id: string): MenuLink[] =>
  links.flatMap((link) => {
    const child = link.children.find((entry) => entry.id === id);
    return child ? [{ ...link, children: link.children.filter((entry) => entry !== child) }, { ...child, children: [] }] : link;
  });

/** Puts a link before or after another one, at that one's level. A dropdown never goes inside another. */
export function dropLink(links: MenuLink[], id: string, targetId: string, place: "before" | "after"): MenuLink[] {
  const dragged = rowsOf(links).find(({ link }) => link.id === id)?.link;
  const isTop = links.some((link) => link.id === targetId);
  if (!dragged || id === targetId || (!isTop && dragged.children.length > 0)) return links;
  const rest = removeLink(links, id);
  const at = (index: number) => (place === "before" ? index : index + 1);
  if (isTop) return rest.toSpliced(at(rest.findIndex((link) => link.id === targetId)), 0, dragged);
  return rest.map((link) => {
    const index = link.children.findIndex((child) => child.id === targetId);
    return index < 0 ? link : { ...link, children: link.children.toSpliced(at(index), 0, asChild(dragged)) };
  });
}
