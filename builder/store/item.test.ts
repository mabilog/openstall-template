import { expect, test } from "vitest";
import { itemRootProps, resolveTextSize } from "./item";

test.each([
  [{ desktop: 56, tablet: "auto", mobile: "auto" }, [56, 48, 39]],
  [{ desktop: 16, tablet: "auto", mobile: "auto" }, [16, 16, 16]],
  [{ desktop: 24, tablet: "auto", mobile: "auto" }, [24, 20, 20]],
  [{ desktop: 56, tablet: "auto", mobile: 12 }, [56, 48, 12]],
] as const)("text sizes for %o", (size, expected) => {
  expect(Object.values(resolveTextSize(size))).toEqual(expected);
});

test("item names become kebab case", () => {
  const visibility = { desktop: true, tablet: true, mobile: true };
  expect(itemRootProps({ id: "a", name: "ImageWithText", kind: "module", visibility })).toHaveProperty("data-module", "image-with-text");
});
