import type { FontId, Scheme, ThemeFile } from "@/builder/content/schemas";
import { FONT_FILES, fontUrl } from "./fonts";

/** Module spacing: [desktop, mobile] in pixels, for each setting. */
const PADDING = { compact: [48, 32], normal: [72, 44], roomy: [104, 64] } as const;

/** The one or two families a theme uses, each once. Only these get a font file. */
export function themeFonts(theme: ThemeFile): FontId[] {
  return [...new Set([theme.fonts.heading, theme.fonts.body])];
}

/**
 * Every value here comes from content that the schema has already checked: colours are #rrggbb,
 * fonts come from a fixed list and sizes are numbers. The output is put in a <style> element
 * unescaped, so a value that is not checked here must never reach it.
 */
const px = (value: number): string => {
  if (!Number.isFinite(value)) throw new Error(`Not a finite number for the theme: ${value}`);
  return `${value}px`;
};

const stack = (id: FontId) => `"${FONT_FILES[id].name}", ${FONT_FILES[id].fallback}`;

export const fontFace = (id: FontId) => `@font-face {
  font-family: "${FONT_FILES[id].name}";
  src: url("${fontUrl(id)}") format("woff2");
  font-weight: 100 900;
  font-display: swap;
}`;

function schemeRules(selector: string, colours: Scheme): string {
  return `${selector} {
    --color-background: ${colours.background};
    --color-text: ${colours.text};
    --color-muted: ${colours.muted};
    --color-accent: ${colours.accent};
    --color-on-accent: ${colours.onAccent};
    --color-border: ${colours.border};
  }`;
}

/** The theme as CSS: the variables for every scheme, the fonts it uses and the shape and spacing. */
export function themeCss(theme: ThemeFile): string {
  const [desktop, mobile] = PADDING[theme.spacing.modules];
  return `${themeFonts(theme).map(fontFace).join("\n")}

@layer theme {
  :root {
    --font-body: ${stack(theme.fonts.body)};
    --font-heading: ${stack(theme.fonts.heading)};
    --font-heading-weight: ${theme.fonts.headingWeight};
    --text-scale: ${theme.fonts.scale};
    --page-width: ${px(theme.spacing.pageWidth)};
    --module-padding: ${px(desktop)};
    --radius: ${px(theme.shape.radius)};
    --radius-button: ${px(theme.shape.buttonRadius)};
    --border-width: ${px(theme.shape.borderWidth)};
  }

  @media (max-width: 767.98px) {
    :root {
      --module-padding: ${px(mobile)};
    }
  }

  ${schemeRules(":root", theme.schemes.plain)}
  ${schemeRules('[data-scheme="tint"]', theme.schemes.tint)}
  ${schemeRules('[data-scheme="dark"]', theme.schemes.dark)}
}`;
}
