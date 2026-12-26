import { expect, test } from "vitest";
import { contrastPairs, contrastRatio } from "./contrast";
import { defaultTheme } from "./default-theme";

test("black on white is the full 21 to 1, in either order", () => {
  expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5);
  expect(contrastRatio("#ffffff", "#000000")).toBeCloseTo(21, 5);
});

test("the grey #767676 on white is just over 4.5 to 1, the AA line for text", () => {
  expect(contrastRatio("#767676", "#ffffff")).toBeGreaterThanOrEqual(4.5);
  expect(contrastRatio("#777777", "#ffffff")).toBeLessThan(4.5);
});

test("each scheme reports its text pairs with their ratios", () => {
  const pairs = contrastPairs(defaultTheme.schemes.plain);
  expect(pairs.map(({ id }) => id)).toEqual(["text", "muted", "accent", "onAccent"]);
  expect(pairs[0]!.ratio).toBeGreaterThan(15);
  expect(pairs.every(({ ratio }) => ratio >= 1 && ratio <= 21)).toBe(true);
});

test("a low-contrast pair is reported below 4.5", () => {
  const pale = contrastPairs({ ...defaultTheme.schemes.plain, text: "#dddddd" });
  expect(pale[0]!.ratio).toBeLessThan(4.5);
});
