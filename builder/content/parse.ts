import { z } from "zod";
import { cssMessage, cssProblem } from "./css";
import { fileKind, FIXED_PAGES, REQUIRED_FILES, serialize } from "./files";
import { cleanLocalizedHtml } from "./html";
import { migrate, NewerFormatError, type Json, type Migrations } from "./migrations";
import { itemSchema, localizedSchema, schemas, type Content, type Item, type LayoutFile, type PageFile, type Product, type Collection } from "./schemas";
import { mapItems, settingsOf, walkItems } from "./walk";

export type Problem = { path: string; message: string; level: "error" | "warning" };
export type Files = Record<string, string>;

type Parsed = { value: unknown; problems: Problem[]; newer: boolean };
type HtmlFields = { description: Product["description"]; details?: Product["details"] };

const cleanItems = (items: Item[]) =>
  mapItems(items, (item) => {
    const cleaned = settingsOf(item).flatMap(({ name, setting, value }) => {
      if (setting.type !== "richText") return [];
      const text = localizedSchema.safeParse(value);
      return text.success ? [[name, cleanLocalizedHtml(text.data)]] : [];
    });
    return { ...item, props: { ...item.props, ...Object.fromEntries(cleaned) } };
  });

const cleanRecord = <T extends HtmlFields>(record: T): T => ({
  ...record,
  description: cleanLocalizedHtml(record.description),
  ...(record.details && { details: record.details.map((row) => ({ ...row, body: cleanLocalizedHtml(row.body) })) }),
});

function cleaned(value: unknown): unknown {
  const file = value as Partial<Pick<PageFile, "modules"> & Pick<LayoutFile, "before" | "after"> & { products: Product[]; collections: Collection[] }>;
  return {
    ...file,
    ...(file.modules && { modules: cleanItems(file.modules) }),
    ...(file.before && { before: cleanItems(file.before) }),
    ...(file.after && { after: cleanItems(file.after) }),
    ...(file.products && { products: file.products.map(cleanRecord) }),
    ...(file.collections && { collections: file.collections.map(cleanRecord) }),
  };
}

function itemLists(value: unknown): Item[][] {
  const { modules, before, after } = value as { modules?: Item[]; before?: Item[]; after?: Item[] };
  return [modules, before, after].filter((list) => list !== undefined);
}

/** Blocks inside slots are loose data to the file's schema, so each one is checked here. */
function nestedProblems(value: unknown): string[] {
  const found: string[] = [];
  const report = (item: Item, error: z.ZodError) =>
    error.issues.forEach((issue) => found.push(`${item.props.id} > ${issue.path.join(".")}: ${issue.message}`));
  for (const list of itemLists(value)) {
    walkItems(list, (item, { parent }) => {
      if (parent) {
        const result = itemSchema.safeParse(item);
        if (!result.success) report(item, result.error);
      }
      const css = typeof item.props.css === "string" ? cssProblem(item.props.css, "item") : null;
      if (css) found.push(`${item.props.id} > css, ${cssMessage(css)}`);
      for (const { name, setting, value: own } of settingsOf(item)) {
        if (setting.type === "slot" && own !== undefined && (!Array.isArray(own) || !own.every((entry) => entry?.type && entry?.props?.id))) {
          found.push(`${item.props.id} > ${name}: must be a list of items`);
        }
      }
    });
  }
  return found;
}

/** Reads one file: text, format version, schema, then cleaned formatted text. */
export function parseFile(path: string, text: string, list?: Migrations): Parsed {
  const fail = (messages: string[], newer = false): Parsed => ({
    value: null,
    newer,
    problems: messages.map((message) => ({ path, message, level: "error" })),
  });
  const kind = fileKind(path);
  if (!kind) return fail(["is not a content file"]);
  if (kind === "css") {
    const problem = cssProblem(text, "store");
    return problem ? fail([cssMessage(problem)]) : { value: text, problems: [], newer: false };
  }
  let json: Json;
  try {
    json = JSON.parse(text) as Json;
    if (!json || typeof json !== "object") return fail(["is not a JSON object"]);
    json = migrate(kind, json, list);
  } catch (error) {
    return fail([error instanceof SyntaxError ? "is not valid JSON" : (error as Error).message], error instanceof NewerFormatError);
  }
  const result = schemas[kind].safeParse(json);
  if (!result.success) return fail(result.error.issues.map((issue) => `${issue.path.join(".") || "file"}: ${issue.message}`));
  const nested = nestedProblems(result.data);
  return nested.length > 0 ? fail(nested) : { value: cleaned(result.data), problems: [], newer: false };
}

/** The file as it should be stored: newest format, cleaned, in the fixed layout. */
export function normalizeFile(path: string, text: string): { text: string; problems: Problem[] } {
  const { value, problems } = parseFile(path, text);
  if (problems.length > 0) return { text, problems };
  return { text: typeof value === "string" ? value : serialize(value), problems };
}

const cache = new Map<string, { text: string; parsed: Parsed }>();

function parseCached(path: string, text: string): Parsed {
  const known = cache.get(path);
  if (known?.text === text) return known.parsed;
  const parsed = parseFile(path, text);
  cache.set(path, { text, parsed });
  return parsed;
}

/** Reads all content files. `content` is null when any of them has an error. */
export function parseContent(files: Files): { content: Content | null; problems: Problem[]; newer: boolean } {
  const problems: Problem[] = REQUIRED_FILES.filter((path) => files[path] === undefined).map((path) => ({
    path,
    message: FIXED_PAGES.some((id) => path.endsWith(`/${id}.json`)) ? "this page must exist" : "is missing",
    level: "error",
  }));
  let newer = false;
  const values: Record<string, unknown> = {};
  for (const [path, text] of Object.entries(files)) {
    const parsed = parseCached(path, text);
    problems.push(...parsed.problems);
    newer ||= parsed.newer;
    values[path] = parsed.value;
  }
  if (problems.length > 0) return { content: null, problems, newer };

  const folder = <T>(name: string) =>
    Object.fromEntries(
      Object.entries(values)
        .filter(([path]) => path.startsWith(`content/${name}/`))
        .map(([path, value]) => [path.slice(`content/${name}/`.length, -".json".length), value as T]),
    );
  const text = folder<{ text: Record<string, string> }>("text");
  const content: Content = {
    site: values["content/site.json"] as Content["site"],
    theme: values["content/theme.json"] as Content["theme"],
    layout: values["content/layout.json"] as Content["layout"],
    css: values["content/custom.css"] as string,
    pages: folder("pages"),
    templates: folder("templates"),
    products: (values["content/products.json"] as { products: Content["products"] }).products,
    collections: (values["content/collections.json"] as { collections: Content["collections"] }).collections,
    reviews: (values["content/reviews.json"] as { reviews: Content["reviews"] } | undefined)?.reviews ?? [],
    text: { en: text.en!.text, fr: text.fr!.text },
  };
  return { content, problems, newer };
}
