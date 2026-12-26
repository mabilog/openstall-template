import { parseArgs } from "node:util";
import type { Item } from "@/builder/content/schemas";
import { contentRoot, readContentFiles } from "@/builder/content/read";
import { walkItems } from "@/builder/content/walk";

/**
 * Prints one part of a content file, so nobody has to read the whole file.
 * Usage: npm run content:get -- pages/home                 the whole file
 *        npm run content:get -- pages/home --outline       every module and block, as a tree
 *        npm run content:get -- pages/home --keys          the top-level keys
 *        npm run content:get -- pages/home 'modules.#hero-1.props.blocks'
 * In a path, a number picks an entry from a list and "#id" picks the entry with that ID.
 * Quote the path: zsh reads a bare # as a comment.
 */

type Found = { ok: true; value: unknown } | { ok: false; message: string };

/** "pages/home" and "content/pages/home.json" name the same file. */
export function fileKey(file: string): string {
  return file.replace(/^content\//, "").replace(/\.json$/, "");
}

const isItem = (value: unknown): value is Item =>
  typeof value === "object" && value !== null && "type" in value && "props" in value;

/** An entry's ID: its own id, the id in its props, or its slug. */
function idOf(value: unknown): string | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  const entry = value as Record<string, unknown>;
  const props = typeof entry.props === "object" && entry.props !== null ? (entry.props as Record<string, unknown>) : {};
  const id = entry.id ?? props.id ?? entry.slug;
  return typeof id === "string" ? id : undefined;
}

function describeList(list: unknown[]): string {
  const ids = list.map(idOf).filter((id): id is string => id !== undefined).slice(0, 20);
  return ids.length > 0 ? `IDs ${ids.join(", ")}` : `${list.length} entries, numbered 0 to ${list.length - 1}`;
}

/** Follows a path of keys, numbers and #IDs through a file. Says where it stopped and what was there. */
export function pick(root: unknown, segments: string[]): Found {
  let value = root;
  const walked: string[] = [];
  for (const segment of segments) {
    const here = walked.length > 0 ? walked.join(".") : "the file";
    if (Array.isArray(value)) {
      const index = segment.startsWith("#")
        ? value.findIndex((entry) => idOf(entry) === segment.slice(1))
        : /^\d+$/.test(segment)
          ? Number(segment)
          : -1;
      if (index < 0 || index >= value.length) return { ok: false, message: `"${segment}" is not in ${here}. It has ${describeList(value)}.` };
      value = value[index];
    } else if (typeof value === "object" && value !== null && segment in value) {
      value = (value as Record<string, unknown>)[segment];
    } else {
      const keys = typeof value === "object" && value !== null ? Object.keys(value).join(", ") : "nothing (it is a plain value)";
      return { ok: false, message: `"${segment}" is not in ${here}. Keys there: ${keys}.` };
    }
    walked.push(segment);
  }
  return { ok: true, value };
}

/** The item tree of a page or layout file: one line per module or block, indented under its parent. */
export function outline(file: unknown): string[] {
  if (typeof file !== "object" || file === null) return ["(not an object)"];
  const lines: string[] = [];
  const depth = new Map<Item, number>();
  for (const key of ["before", "modules", "after"]) {
    const list = (file as Record<string, unknown>)[key];
    if (!Array.isArray(list) || !list.every(isItem)) continue;
    lines.push(`[${key}]`);
    walkItems(list, (item, place) => {
      const level = place.parent ? (depth.get(place.parent) ?? 0) + 1 : 0;
      depth.set(item, level);
      const suffix = place.parent ? ` (${place.slot})` : "";
      lines.push(`${"  ".repeat(level)}${item.type} ${String(item.props.id)}${suffix}`);
    }, null, key);
  }
  return lines.length > 0 ? lines : ["(no modules or blocks in this file; try --keys)"];
}

/** One line per top-level key: the type of its value, and the number of entries in a list. */
export function keysOf(file: unknown): string[] {
  if (typeof file !== "object" || file === null) return [String(file)];
  return Object.entries(file).map(([key, value]) => {
    if (Array.isArray(value)) return `${key}: list of ${value.length}`;
    if (typeof value === "object" && value !== null) return `${key}: object with ${Object.keys(value).length} keys`;
    return `${key}: ${JSON.stringify(value)}`;
  });
}

export async function main(args: string[]): Promise<void> {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: { outline: { type: "boolean" }, keys: { type: "boolean" } },
  });
  const [file, path = ""] = positionals;
  if (!file) throw new Error("Usage: npm run content:get -- <file> [path] [--outline | --keys]. Example: npm run content:get -- pages/home --outline");

  const { files } = await readContentFiles(contentRoot());
  const wanted = fileKey(file);
  const found = Object.keys(files).find((name) => fileKey(name) === wanted);
  if (!found) throw new Error(`No content file "${wanted}". The files are: ${Object.keys(files).map(fileKey).join(", ")}`);
  const text = files[found] ?? "";
  if (!found.endsWith(".json")) {
    if (path) throw new Error(`${found} is not JSON, so it has no path to follow`);
    console.log(text);
    return;
  }

  const data: unknown = JSON.parse(text);
  console.log(`# ${found}`);
  if (values.outline) return void console.log(outline(data).join("\n"));
  if (values.keys && !path) return void console.log(keysOf(data).join("\n"));

  const result = pick(data, path ? path.split(".") : []);
  if (!result.ok) throw new Error(result.message);
  console.log(typeof result.value === "string" ? result.value : JSON.stringify(result.value, null, 2));
}
