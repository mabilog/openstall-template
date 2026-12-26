import { readContentFiles } from "@/builder/content/read";
import { serialize } from "@/builder/content/files";
import { parseContent, type Files } from "@/builder/content/parse";
import type { Item } from "@/builder/content/schemas";
import { SAMPLE } from "./reset-store";

export const starter = () => readContentFiles(SAMPLE);

export type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- tests reach into files freely

/** A copy of the files with one of them changed. */
export function edit(files: Files, path: string, change: (json: Json) => void): Files {
  const json = JSON.parse(files[path]!) as Json;
  change(json);
  return { ...files, [path]: serialize(json) };
}

export const contentOf = (files: Files) => {
  const { content, problems } = parseContent(files);
  if (!content) throw new Error(JSON.stringify(problems));
  return content;
};

export const everywhere = { desktop: true, tablet: true, mobile: true };
export const heading = (id: string, more: Json = {}): Item => ({ type: "Heading", props: { id, visibility: everywhere, text: { en: "Hi", fr: "Salut" }, level: "h2", ...more } });
export const HOME = "content/pages/home.json";
