import { ESLint } from "eslint";
import tseslint from "typescript-eslint";
import { expect, test } from "vitest";
import { importRules } from "../eslint.config.mjs";

test.each(["modules/bad/component.tsx", "modules/products/component.tsx", "app/store/page.tsx", "builder/editor/bad.ts", "builder/store/bad.ts", "registry.ts"])(
  "the import rules refuse %s",
  async (file) => {
    const parser = { files: ["**/*.{ts,tsx}"], languageOptions: { parser: tseslint.parser } };
    const eslint = new ESLint({ overrideConfigFile: true, overrideConfig: [parser, ...importRules] as ESLint.Options["overrideConfig"] });
    const [result] = await eslint.lintFiles(`tests/lint-fixtures/${file}`);
    expect(result?.messages.map(({ ruleId }) => ruleId)).toEqual(["no-restricted-imports"]);
  },
);
