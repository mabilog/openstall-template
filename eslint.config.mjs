import { defineConfig, globalIgnores } from "eslint/config";
import next from "eslint-config-next";
import tseslint from "typescript-eslint";

/** Who may import what. See docs/context/architecture.md. */
const forbid = (files, group, message, ignores = []) => ({
  files,
  ignores: [...ignores, "**/*.test.*"],
  rules: { "no-restricted-imports": ["error", { patterns: [{ group, message }] }] },
});

const EDITOR = ["**/builder/editor/**", "**/editor/*"];
const SERVER = ["**/builder/storage/**", "**/builder/auth/**", "**/builder/reviews/**", "**/storage/*", "**/auth/*"];
const PUCK = ["@puckeditor/core", "@puckeditor/core/*"];

export const importRules = [
  forbid(
    ["**/modules/**", "**/blocks/**"],
    [...PUCK, ...EDITOR, ...SERVER, "**/builder/content/**", "**/content/**", "**/builder/catalog/**"],
    "Modules and blocks get everything as props. They may import builder/store and builder/cart only.",
  ),
  forbid(["**/registry.ts"], ["!./**/settings", "./**/component", "**/builder/**"], "The registry imports settings.ts files only."),
  forbid(["**/builder/store/**", "**/builder/content/**"], [...EDITOR, ...SERVER], "Store code must not reach the editor or the server's own code."),
  forbid(["**/builder/catalog/**"], [...EDITOR, ...SERVER], "The catalogue is part of the store, and must not reach the editor."),
  forbid(["**/app/**"], [...EDITOR, ...SERVER], "Store pages must not import the editor.", ["**/app/(editor)/**", "**/app/api/**"]),
  forbid(["**/builder/editor/**"], SERVER, "The editor runs in the browser. Call an /api/editor route instead."),
];

export default defineConfig([
  globalIgnores([".next/**", ".reviews/**", "next-env.d.ts", "tests/lint-fixtures/**", ".test-store/**", "playwright-report/**", "test-results/**", "playwright-report/**", ".test-store/**"]),
  ...next,
  { files: ["**/*.{ts,tsx}"], plugins: { "@typescript-eslint": tseslint.plugin }, rules: { "@typescript-eslint/no-explicit-any": "error", "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }] } },
  ...importRules,
]);
