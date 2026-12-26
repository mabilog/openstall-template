import "server-only";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { checkContent } from "./check";
import { fileKind } from "./files";
import { parseContent, type Files } from "./parse";
import type { Content, SiteFile } from "./schemas";

/** Tests point this at a copy, so they never touch the real content. Ignored in production. */
export function contentRoot(): string {
  const other = process.env.NODE_ENV === "production" ? undefined : process.env.CONTENT_ROOT;
  return other ? path.resolve(/* turbopackIgnore: true */ other) : process.cwd();
}

export async function readContentFiles(root: string): Promise<{ files: Files; images: string[] }> {
  const list = async (folder: string) => {
    const entries = await readdir(path.join(root, folder), { recursive: true, withFileTypes: true }).catch(() => []);
    return entries
      .filter((entry) => entry.isFile() && !entry.name.startsWith("."))
      .map((entry) => path.relative(root, path.join(entry.parentPath, entry.name)).split(path.sep).join("/"))
      .sort();
  };
  const paths = (await list("content")).filter((file) => fileKind(file));
  const files = await Promise.all(paths.map(async (file) => [file, await readFile(path.join(root, file), "utf8")] as const));
  return { files: Object.fromEntries(files), images: await list("public/images") };
}

/** Only the store settings, for the language routing in development. */
export async function readSite(): Promise<SiteFile> {
  return JSON.parse(await readFile(path.join(contentRoot(), "content/site.json"), "utf8")) as SiteFile;
}

let cached: Promise<Content> | undefined;
/** The warnings of the last reading. Development reads on every request, and says each thing once. */
let told: string[] = [];

async function load(): Promise<Content> {
  const { files, images } = await readContentFiles(contentRoot());
  const { content, problems } = parseContent(files);
  // Only a build has the photos beside it. On the live site the same content was checked by its build.
  const isServing = process.env.NODE_ENV === "production" && process.env.NEXT_PHASE !== "phase-production-build";
  const all = content ? (isServing ? [] : checkContent(content, images)) : problems;
  const lines = (level: string) => all.filter((problem) => problem.level === level).map(({ path: file, message }) => `${file}: ${message}`);
  const warnings = lines("warning");
  warnings.filter((line) => !told.includes(line)).forEach((line) => console.warn(`Content warning: ${line}`));
  told = warnings;
  if (!content || lines("error").length > 0) throw new Error(`The content has errors.\n${lines("error").join("\n")}`);
  return content;
}

/** Content for store pages. Read once in a build, and every time in development. */
export function readContent(): Promise<Content> {
  if (process.env.NODE_ENV !== "production") return load();
  return (cached ??= load());
}
