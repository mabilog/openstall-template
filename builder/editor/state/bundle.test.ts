import { strToU8, unzipSync, zipSync, type Zippable } from "fflate";
import { expect, test } from "vitest";
import { edit, HOME, starter, type Json } from "@/tests/helpers/content";
import { readBundle, writeBundle } from "./bundle";
import { RequestError } from "./api";

const store = async () => (await starter()).files;
const manifest = { format: "openstall", formatVersion: 1, builderVersion: "0.1.0", createdAt: "2026-12-25T10:00:00.000Z", kind: "store", itemTypes: [] };
const zipOf = (parts: Record<string, string | Uint8Array | [Uint8Array, object]>) =>
  zipSync({ "manifest.json": strToU8(JSON.stringify(manifest)), ...Object.fromEntries(Object.entries(parts).map(([path, part]) => [path, typeof part === "string" ? strToU8(part) : part])) } as Zippable);
const codeOf = (zip: Uint8Array) => {
  try {
    readBundle(zip);
  } catch (error) {
    return error instanceof RequestError ? [error.code, ...error.problems.map(({ path }) => path)] : error;
  }
  return null;
};

/** Changes the size that the zip's list gives for its only big file. */
function claim(zip: Uint8Array, path: string, size: number): Uint8Array {
  const bytes = Buffer.from(zip);
  let at = bytes.indexOf(Buffer.from([0x50, 0x4b, 1, 2]));
  while (bytes.toString("utf8", at + 46, at + 46 + bytes.readUInt16LE(at + 28)) !== path) at = bytes.indexOf(Buffer.from([0x50, 0x4b, 1, 2]), at + 4);
  bytes.writeUInt32LE(size, at + 24);
  return new Uint8Array(bytes);
}

test("what is written is read again, with the modules it uses and nothing else in it", async () => {
  const files = await store();
  const photos = { "public/images/a.webp": new Uint8Array([1, 2, 3]) };
  const zip = writeBundle({ kind: "store", builderVersion: "0.1.0", files, photos });
  const back = readBundle(zip);
  expect(back.files).toEqual(files);
  expect(back.photos).toEqual(photos);
  expect(back.manifest).toMatchObject({ format: "openstall", formatVersion: 1, kind: "store" });
  expect(back.manifest.itemTypes).toEqual(expect.arrayContaining(["Button", "Header", "Hero", "Multicolumn"]));
  expect(Object.keys(unzipSync(zip)).filter((path) => !/^(manifest\.json$|content\/|public\/images\/)/.test(path))).toEqual([]);
});

test("files that do not belong are refused by name", () => {
  for (const path of ["../../package.json", "content/../../package.json", "/content/site.json", "content\\site.json", "public/images/evil.js", "public/images/a/b.webp", "content/pages/evil.js", "app/page.tsx", ".env.local", "content/reviews/waiting.json", "__proto__"]) {
    expect(codeOf(zipOf({ [path]: "alert(1)" })), path).toEqual(["bundle-path", path]);
  }
  // A link, as "zip --symlinks" writes it.
  expect(codeOf(zipOf({ "content/site.json": [strToU8("../../package.json"), { os: 3, attrs: (0o120777 << 16) >>> 0 }] }))).toEqual(["bundle-path", "content/site.json"]);
});

test("a file that would fill the memory is refused before it is unpacked", () => {
  // Shrinks to a thousandth.
  expect(codeOf(zipOf({ "content/custom.css": new Uint8Array(20_000_000) }))).toEqual(["bundle-too-large"]);
  const noise = Uint8Array.from({ length: 5_000_000 }, (_, index) => (index * 7919) % 251);
  const photo = "public/images/big.webp";
  const plain = zipOf({ [photo]: [noise, { level: 0 }] });
  expect(codeOf(claim(plain, photo, 400_000_000))).toEqual(["bundle-too-large"]);
  expect(codeOf(zipOf(Object.fromEntries(Array.from({ length: 1001 }, (_, index) => [`public/images/p-${index}.webp`, "x"]))))).toEqual(["bundle-too-large"]);
});

test("a wrong or damaged file is refused, and so is one from a newer version", async () => {
  const files = await store();
  const good = writeBundle({ kind: "store", builderVersion: "0.1.0", files, photos: {} });
  expect(codeOf(strToU8("not a zip at all, only some text"))).toEqual(["bundle-unreadable"]);
  expect(codeOf(good.slice(0, good.length / 2))).toEqual(["bundle-unreadable"]);
  expect(codeOf(zipSync({ "content/site.json": strToU8("{}") }))).toEqual(["bundle-unreadable"]);
  expect(codeOf(zipOf({ "manifest.json": JSON.stringify({ ...manifest, formatVersion: 2 }) }))).toEqual(["bundle-newer"]);
  expect(codeOf(zipOf({ ...files, [HOME]: edit(files, HOME, (json: Json) => (json.schemaVersion = 99))[HOME]! }))).toEqual(["bundle-newer", HOME]);
  expect(codeOf(zipOf({ ...files, "content/custom.css": "body { color: red" }))).toEqual(["invalid-content", "content/custom.css"]);
  expect(codeOf(zipOf({ "manifest.json": JSON.stringify({ ...manifest, kind: "page" }), ...files }))).toEqual(["bundle-unreadable"]);
});
