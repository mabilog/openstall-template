import { afterEach, expect, test } from "vitest";
import { checkContent } from "@/builder/content/check";
import { contentOf, starter } from "@/tests/helpers/content";
import en from "../editor/messages/en.json";
import { EDITOR_LANGUAGES } from "../editor/messages/languages";
import { changedSlots, defaultText } from "./default-text";
import { storeText } from "./store-data";

afterEach(() => void delete defaultText.en["test.amount"]);

test("a slot that is removed, misspelled or added is noticed", () => {
  const original = "Spend {amount} more";
  expect(changedSlots(original, "Only {amount} to go")).toEqual([]);
  for (const text of ["Spend more", "Spend {amont} more", "Spend {amount more", "Spend {amount} {more}"]) expect(changedSlots(original, text), text).toEqual(["{amount}"]);
  expect(changedSlots("Footer", "Footer {x}")).toEqual([]);
});

test("the server refuses a text that lost its slot, and an empty one shows the original", async () => {
  defaultText.en["test.amount"] = "Spend {amount} more";
  const content = structuredClone(contentOf((await starter()).files));
  content.text.en["test.amount"] = "Spend more";
  expect(checkContent(content, []).filter(({ path }) => path === "content/text/en.json")).toMatchObject([{ level: "error" }]);
  content.text.en["test.amount"] = "";
  expect(storeText(content, "en")["test.amount"]).toBe("Spend {amount} more");
  // French has neither its own nor an original here, so it shows the English one.
  expect(storeText(content, "fr")["test.amount"]).toBe("Spend {amount} more");
});

test("each editor language keeps the slots of the English text", () => {
  const slots = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();
  for (const [language, { text }] of Object.entries(EDITOR_LANGUAGES)) {
    for (const [key, english] of Object.entries(en)) expect(slots(text[key as keyof typeof en]), `${language} ${key}`).toEqual(slots(english));
  }
});
