import type { ThemeFile } from "@/builder/content/schemas";

/**
 * The theme a store starts with. "Back to the original theme" in the editor copies from here.
 * Kept in code, not read from content/, because the owner changes content/theme.json.
 */
export const defaultTheme: ThemeFile = {
  schemaVersion: 1,
  logo: { image: null, widthDesktop: 140, widthMobile: 100, icon: null },
  schemes: {
    plain: { background: "#ffffff", text: "#121212", muted: "#4a4a4a", accent: "#8a4b20", onAccent: "#ffffff", border: "#d9d9d9" },
    tint: { background: "#f5efe6", text: "#121212", muted: "#4a4a4a", accent: "#8a4b20", onAccent: "#ffffff", border: "#ddd0bd" },
    dark: { background: "#2b1d14", text: "#fdf8f1", muted: "#e4d8ca", accent: "#fdf8f1", onAccent: "#2b1d14", border: "#5a4636" },
  },
  fonts: { heading: "fraunces", body: "inter", headingWeight: 500, scale: 1 },
  shape: { radius: 0, buttonRadius: 0, borderWidth: 1 },
  spacing: { pageWidth: 1200, modules: "normal" },
};
