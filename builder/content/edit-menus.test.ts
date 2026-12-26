import { expect, test } from "vitest";
import { canNest, dropLink, moveLink, nestLink, removeLink, rowsOf, setLink, unnestLink, type MenuLink } from "./edit-menus";

const link = (id: string, ...children: string[]): MenuLink => ({ id, label: { en: id }, link: { kind: "cart" }, children: children.map((child) => ({ id: child, label: { en: child }, link: { kind: "cart" } })) });
const menu = [link("a"), link("b", "b1", "b2"), link("c")];
/** "a b(b1 b2) c" */
const shape = (links: MenuLink[]) => links.map(({ id, children }) => (children.length ? `${id}(${children.map((child) => child.id).join(" ")})` : id)).join(" ");

test("links move and go within their own list", () => {
  expect(rowsOf(menu).map(({ link: { id }, depth }) => `${id}${depth}`)).toEqual(["a0", "b0", "b11", "b21", "c0"]);
  expect(shape(moveLink(menu, "c", -1))).toBe("a c b(b1 b2)");
  expect(shape(moveLink(menu, "b2", -1))).toBe("a b(b2 b1) c");
  expect(shape(moveLink(menu, "b1", -1))).toBe("a b(b1 b2) c");
  expect(shape(removeLink(menu, "b1"))).toBe("a b(b2) c");
  expect(setLink(menu, "b2", { label: { en: "New" } })[1]!.children[1]!.label).toEqual({ en: "New" });
});

test("a link goes into a dropdown and out again, and dropdowns never go deeper", () => {
  expect([..."abc"].map((id) => canNest(menu, id))).toEqual([false, false, true]);
  expect(shape(nestLink(menu, "c"))).toBe("a b(b1 b2 c)");
  expect(nestLink(menu, "c")[1]!.children[2]).not.toHaveProperty("children");
  expect(nestLink(menu, "b")).toBe(menu);
  expect(shape(unnestLink(menu, "b1"))).toBe("a b(b2) b1 c");
  expect(unnestLink(menu, "b1")[2]!.children).toEqual([]);
});

test("a dragged link lands beside the other one, at its level", () => {
  expect(shape(dropLink(menu, "c", "a", "before"))).toBe("c a b(b1 b2)");
  expect(shape(dropLink(menu, "a", "b1", "after"))).toBe("b(b1 a b2) c");
  expect(shape(dropLink(menu, "b1", "c", "after"))).toBe("a b(b2) c b1");
  expect(shape(dropLink(menu, "b", "a", "before"))).toBe("b(b1 b2) a c");
  for (const [id, target] of [["b", "b1"], ["a", "a"], ["gone", "a"]] as const) expect(dropLink(menu, id, target, "after")).toBe(menu);
});
