import type { Scheme } from "@/builder/content/schemas";

/** WCAG 2.2 AA for normal text. */
export const MIN_TEXT_CONTRAST = 4.5;

const channel = (value: number): number => {
  const share = value / 255;
  return share <= 0.03928 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
};

/** Relative luminance of a #rrggbb colour, from 0 (black) to 1 (white), as WCAG defines it. */
export function luminance(hex: string): number {
  const value = Number.parseInt(hex.slice(1), 16);
  return 0.2126 * channel((value >> 16) & 255) + 0.7152 * channel((value >> 8) & 255) + 0.0722 * channel(value & 255);
}

/** The contrast ratio of two colours, from 1 to 21. The order does not matter. */
export function contrastRatio(a: string, b: string): number {
  const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (lighter! + 0.05) / (darker! + 0.05);
}

export type PairId = "text" | "muted" | "accent" | "onAccent";

/** The text on background pairs a scheme uses. The editor shows each ratio, and warns under 4.5 to 1. */
export function contrastPairs(colours: Scheme): { id: PairId; text: string; background: string; ratio: number }[] {
  const pairs: [PairId, string, string][] = [
    ["text", colours.text, colours.background],
    ["muted", colours.muted, colours.background],
    ["accent", colours.accent, colours.background],
    ["onAccent", colours.onAccent, colours.accent],
  ];
  return pairs.map(([id, text, background]) => ({ id, text, background, ratio: contrastRatio(text, background) }));
}
