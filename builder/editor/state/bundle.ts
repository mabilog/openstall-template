import { strToU8, unzipSync, zipSync, type Zippable } from "fflate";
import { z } from "zod";
import { fileKind, isImagePath } from "@/builder/content/files";
import { normalizeFile, parseFile, type Files } from "@/builder/content/parse";
import type { Item } from "@/builder/content/schemas";
import { walkItems } from "@/builder/content/walk";
import { RequestError } from "./api";

/** The exported file: a zip with manifest.json, content/ and public/images/. */

const FORMAT_VERSION = 1;
const MANIFEST = "manifest.json";
const MAX_FILES = 1000;
export const MAX_BYTES = 300 * 1024 * 1024;
const MAX_RATIO = 100;

const manifestSchema = z.object({
  format: z.literal("openstall"),
  formatVersion: z.int().min(1),
  builderVersion: z.string(),
  createdAt: z.iso.datetime(),
  kind: z.enum(["store", "page"]),
  itemTypes: z.array(z.string()),
});
export type Manifest = z.infer<typeof manifestSchema>;
/** Photos by their path, such as "public/images/a.webp". */
export type PhotoBytes = Record<string, Uint8Array<ArrayBuffer>>;
export type Bundle = { manifest: Manifest; files: Files; photos: PhotoBytes };

/** Every kind of module and block in some content files. */
export function itemTypesIn(files: Files): string[] {
  const types = new Set<string>();
  for (const [path, text] of Object.entries(files)) {
    if (!path.endsWith(".json")) continue;
    const { before = [], modules = [], after = [] } = JSON.parse(text) as { before?: Item[]; modules?: Item[]; after?: Item[] };
    walkItems([...before, ...modules, ...after], ({ type }) => void types.add(type));
  }
  return [...types].sort();
}

export function writeBundle({ kind, builderVersion, files, photos }: Pick<Manifest, "kind" | "builderVersion"> & Omit<Bundle, "manifest">): Uint8Array<ArrayBuffer> {
  const manifest: Manifest = { format: "openstall", formatVersion: FORMAT_VERSION, builderVersion, createdAt: new Date().toISOString(), kind, itemTypes: itemTypesIn(files) };
  const texts = Object.entries({ [MANIFEST]: `${JSON.stringify(manifest, null, 2)}\n`, ...files }).map(([path, text]) => [path, strToU8(text)]);
  // Photos are packed already.
  const images = Object.entries(photos).map(([path, bytes]) => [path, [bytes, { level: 0 }]]);
  const all = Object.fromEntries([...texts, ...images]) as Zippable;
  const size = Object.values(photos).reduce((sum, { length }) => sum + length, 0);
  // Better no file than one that no project would take back.
  if (Object.keys(all).length > MAX_FILES || size > MAX_BYTES * 0.95) throw new RequestError("bundle-too-large", "");
  return zipSync(all) as Uint8Array<ArrayBuffer>;
}

/** Opens a file from anywhere. Sizes and names are checked before each part is unpacked, and nothing is unpacked beyond the size it claims. */
export function readBundle(zip: Uint8Array): Bundle {
  let count = 0;
  let unpacked = 0;
  let parts: Record<string, Uint8Array>;
  try {
    parts = unzipSync(zip, {
      filter: ({ name, size, originalSize, attrs }) => {
        const isLink = attrs >>> 28 === 0xa;
        if (isLink || !(name === MANIFEST || fileKind(name) || isImagePath(name))) throw new RequestError("bundle-path", "", [{ path: name.slice(0, 200), message: "" }]);
        count += 1;
        unpacked += Math.max(size, originalSize);
        if (count > MAX_FILES || unpacked > MAX_BYTES || originalSize > size * MAX_RATIO) throw new RequestError("bundle-too-large", "");
        return true;
      },
    });
  } catch (error) {
    throw error instanceof RequestError ? error : new RequestError("bundle-unreadable", String(error));
  }

  const { [MANIFEST]: first, ...rest } = parts;
  const files: Files = {};
  const photos: PhotoBytes = {};
  let manifest: Manifest;
  try {
    const decode = (bytes: Uint8Array | undefined) => new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    const json = JSON.parse(decode(first)) as { format?: unknown; formatVersion?: unknown } | null;
    if (json?.format === "openstall" && Number(json.formatVersion) > FORMAT_VERSION) throw new RequestError("bundle-newer", "");
    manifest = manifestSchema.parse(json);
    for (const [path, bytes] of Object.entries(rest)) {
      if (isImagePath(path)) photos[path] = new Uint8Array(bytes);
      else files[path] = decode(bytes);
    }
  } catch (error) {
    throw error instanceof RequestError ? error : new RequestError("bundle-unreadable", String(error));
  }

  for (const [path, text] of Object.entries(files)) {
    const { problems, newer } = parseFile(path, text);
    if (newer) throw new RequestError("bundle-newer", "", problems);
    if (problems.length > 0) throw new RequestError("invalid-content", "", problems);
    files[path] = normalizeFile(path, text).text;
  }
  const paths = Object.keys(files);
  if (manifest.kind === "page" && (paths.length !== 1 || fileKind(paths[0]!) !== "page")) throw new RequestError("bundle-unreadable", "A page export holds one page");
  return { manifest, files, photos };
}
