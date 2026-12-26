import type { FontId } from "@/builder/content/schemas";

/**
 * The ten fonts a theme may use. Each file is in public/fonts/<id>/, with its licence (SIL Open Font
 * License) beside it. The site serves them itself; no font service is contacted.
 */
export const FONT_FILES: Record<FontId, { name: string; fallback: "sans-serif" | "serif" }> = {
  inter: { name: "Inter", fallback: "sans-serif" },
  "source-sans-3": { name: "Source Sans 3", fallback: "sans-serif" },
  "work-sans": { name: "Work Sans", fallback: "sans-serif" },
  "dm-sans": { name: "DM Sans", fallback: "sans-serif" },
  "nunito-sans": { name: "Nunito Sans", fallback: "sans-serif" },
  karla: { name: "Karla", fallback: "sans-serif" },
  lora: { name: "Lora", fallback: "serif" },
  merriweather: { name: "Merriweather", fallback: "serif" },
  "playfair-display": { name: "Playfair Display", fallback: "serif" },
  fraunces: { name: "Fraunces", fallback: "serif" },
};

export const fontUrl = (id: FontId): string => `/fonts/${id}/${id}.woff2`;
