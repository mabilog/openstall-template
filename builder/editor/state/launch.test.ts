import { expect, test } from "vitest";
import { definitions } from "@/builder/store/definitions";
import { contentOf, edit, starter, type Json } from "@/tests/helpers/content";
import type { EditorText } from "../messages/use-editor-text";
import { launchList, titleCount } from "./launch";

const t = ((key: string) => key) as unknown as EditorText;

test("the launch list names starting texts and pages without exactly one main title", async () => {
  const { files } = await starter();
  const list = (changed = files) => launchList(contentOf(changed), t, definitions as Parameters<typeof launchList>[2]);
  expect(list().map(({ kind, pageId }) => [kind, pageId]).sort()).toEqual(["privacy", "returns", "shipping", "terms"].map((id) => ["text", id]));
  const terms = (change: (blocks: Json[]) => void) => edit(files, "content/pages/terms.json", (page) => change(page.modules[0].props.blocks));
  expect(list(terms((blocks) => (blocks[1]!.props.text = { en: "<p>Ours.</p>", fr: "<p>À nous.</p>" }))).map(({ pageId }) => pageId)).not.toContain("terms");
  expect(list(terms((blocks) => blocks.shift()))).toContainEqual({ kind: "noTitle", pageId: "terms" });
  expect(list(terms((blocks) => blocks.push({ ...blocks[0]!, props: { ...blocks[0]!.props, id: "Heading-two" } })))).toContainEqual({ kind: "manyTitles", pageId: "terms" });
  // A hidden title does not count.
  const hidden = contentOf(terms((blocks) => (blocks[0]!.props.visibility = { desktop: false, tablet: false, mobile: false })));
  expect(titleCount(hidden.pages.terms!.modules)).toBe(0);
});
