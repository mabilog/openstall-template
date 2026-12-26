import { expect, test } from "vitest";
import { walkItems } from "@/builder/content/walk";
import { definitions } from "@/builder/store/definitions";
import { contentOf, starter } from "@/tests/helpers/content";
import { guideModules, guidePage, SAMPLE_PHOTO } from "./style-guide";

const typesIn = (modules: ReturnType<typeof guideModules>) => {
  const types = new Set<string>();
  walkItems(modules, ({ type }) => void types.add(type));
  return types;
};

test("the style guide has every module and block, with photos and no ID twice", async () => {
  const content = contentOf((await starter()).files);
  const modules = guideModules(content);
  expect(Object.keys(definitions).filter((type) => !typesIn(modules).has(type))).toEqual([]);
  const ids: string[] = [];
  walkItems(modules, ({ props }) => void ids.push(props.id));
  expect(new Set(ids).size).toBe(ids.length);
  expect(modules.find(({ type }) => type === "Hero")!.props.image).toMatchObject({ src: expect.stringMatching(/^\/images\//) });
  expect([guidePage("Hero"), guidePage("ProductReviews"), guidePage("NotFoundMessage")]).toEqual(["home", "template:product", "template:not-found"]);
});

test("a store without products or photos still has a style guide", async () => {
  const content = contentOf((await starter()).files);
  const empty = { ...content, products: [], collections: [], pages: { ...content.pages, home: { ...content.pages.home!, modules: [] } } };
  expect(guideModules(empty).find(({ type }) => type === "Hero")!.props.image).toEqual(SAMPLE_PHOTO);
});
