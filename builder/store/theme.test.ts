import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { describe, expect, test } from "vitest";
import { FONTS, schemas, type ThemeFile } from "@/builder/content/schemas";
import { defaultTheme } from "./default-theme";
import { FONT_FILES, fontUrl } from "./fonts";
import { themeCss, themeFonts } from "./theme-css";

const withTheme = (change: (theme: ThemeFile) => void): ThemeFile => {
  const theme = structuredClone(defaultTheme);
  change(theme);
  return theme;
};

describe("the theme", () => {
  test("the starting theme is valid under the schema", () => {
    expect(schemas.theme.safeParse(defaultTheme).success).toBe(true);
  });

  test("a value that tries to leave the colour is refused by the schema", () => {
    const attack = withTheme((theme) => (theme.schemes.plain.accent = "red; } body { display: none"));
    expect(schemas.theme.safeParse(attack).success).toBe(false);
  });

  test("a font outside the list is refused by the schema", () => {
    const attack = withTheme((theme) => (theme.fonts.body = "comic-sans" as ThemeFile["fonts"]["body"]));
    expect(schemas.theme.safeParse(attack).success).toBe(false);
  });

  test("the CSS loads only the two families the theme uses, once each", () => {
    const css = themeCss(defaultTheme);
    expect(themeFonts(defaultTheme)).toEqual(["fraunces", "inter"]);
    expect(css.match(/@font-face/g)).toHaveLength(2);
    expect(css).toContain(`src: url("${fontUrl("fraunces")}")`);
    expect(css).toContain(`src: url("${fontUrl("inter")}")`);
    expect(css).not.toContain("merriweather");
  });

  test("one family for both headings and text loads one font file", () => {
    const css = themeCss(withTheme((theme) => (theme.fonts.heading = "inter")));
    expect(css.match(/@font-face/g)).toHaveLength(1);
  });

  test("the CSS sets every scheme's colours from the theme", () => {
    const css = themeCss(withTheme((theme) => (theme.schemes.dark.accent = "#abcdef")));
    expect(css).toContain('[data-scheme="dark"] {');
    expect(css).toContain("--color-accent: #abcdef;");
    expect(css).toContain("--color-accent: #8a4b20;");
  });

  test("module spacing changes with the setting, and is smaller on a phone", () => {
    const css = themeCss(withTheme((theme) => (theme.spacing.modules = "roomy")));
    expect(css).toContain("--module-padding: 104px;");
    expect(css).toContain("--module-padding: 64px;");
  });

  test("a number that is not finite is refused before it reaches the CSS", () => {
    expect(() => themeCss(withTheme((theme) => (theme.shape.radius = Number.POSITIVE_INFINITY)))).toThrow(/Not a finite number/);
  });

  test("every font in the list has its file and its licence beside it", async () => {
    for (const id of FONTS) {
      expect(FONT_FILES[id].name).toBeTruthy();
      expect((await stat(path.join("public", fontUrl(id)))).size).toBeGreaterThan(1000);
      const licence = await readFile(path.join("public/fonts", id, "OFL.txt"), "utf8");
      expect(licence).toContain("SIL OPEN FONT LICENSE");
    }
  });
});

/** Every .css and .tsx file under a folder. */
async function sourceFiles(folder: string): Promise<string[]> {
  const entries = await readdir(folder, { recursive: true });
  return entries.filter((file) => /\.(css|tsx)$/.test(file)).map((file) => path.join(folder, file));
}

describe("modules and blocks", () => {
  test("contain no raw colours, and no font names: those come from the theme", async () => {
    const hex = /#[0-9a-fA-F]{3,8}\b/;
    const functions = /\b(rgba?|hsla?)\(/;
    const names = new RegExp(`\\b(${Object.values(FONT_FILES).map(({ name }) => name).join("|")})\\b`);
    const found: string[] = [];
    for (const file of [...(await sourceFiles("modules")), ...(await sourceFiles("blocks"))]) {
      const lines = (await readFile(file, "utf8")).split("\n");
      lines.forEach((line, index) => {
        if (hex.test(line) || functions.test(line) || names.test(line)) found.push(`${file}:${index + 1}: ${line.trim()}`);
      });
    }
    expect(found).toEqual([]);
  });
});
