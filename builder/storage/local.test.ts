import { cp, chmod, mkdir, mkdtemp, readdir, readFile, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";
import type { User } from "@/builder/auth/users";
import { serialize } from "@/builder/content/files";
import { edit, HOME, type Json } from "@/tests/helpers/content";
import { SAMPLE } from "@/tests/helpers/reset-store";
import { localStorage } from "./local";
import { save } from "./save";
import type { Storage } from "./types";

const developer: User = { email: "dev@x.test", name: "Dev", role: "developer" };
const owner: User = { ...developer, role: "owner" };
let root: string;
let storage: Storage;

beforeEach(async () => {
  root = await mkdtemp(path.join(tmpdir(), "openstall-"));
  await cp(`${SAMPLE}/content`, path.join(root, "content"), { recursive: true });
  await cp(`${SAMPLE}/public/images`, path.join(root, "public/images"), { recursive: true });
  storage = localStorage(root);
});
afterEach(async () => {
  await chmod(path.join(root, "content/text"), 0o755);
  await rm(root, { recursive: true });
});

const change = async (file: string, edits: (json: Json) => void) => ({ path: file, content: edit((await storage.readAll()).files, file, edits)[file]! });
const rename = (json: Json) => (json.title = { en: "New" });

test("a save is written and gives a new revision", async () => {
  const base = await storage.head();
  const { revision } = await save(storage, developer, { base, changes: [await change(HOME, rename)] });
  expect(revision).not.toBe(base);
  expect(JSON.parse(await readFile(path.join(root, HOME), "utf8")).title).toEqual({ en: "New" });
  expect(await storage.changedSince(base)).toBeNull();
});

test("a save that changes nothing writes nothing", async () => {
  const base = await storage.head();
  expect(await save(storage, developer, { base, changes: [await change(HOME, () => {})] })).toEqual({ revision: base });
});

test.each(["../package.json", "/etc/hosts", "content%2Fsite.json", "content/pages/%2e%2e%2fsite.json", "content/other.json", "content/../package.json", "public/images/../../x.webp", "public/images/a.svg"])(
  "the path %s is refused",
  async (bad) => {
    const base = await storage.head();
    const refused = { code: "invalid-path", problems: [expect.objectContaining({ path: bad })] };
    await expect(save(storage, developer, { base, changes: [{ path: bad, content: "{}" }] })).rejects.toMatchObject(refused);
    if (!bad.endsWith(".svg")) await expect(save(storage, developer, { base, changes: [{ path: bad, deleted: true }] })).rejects.toMatchObject(refused);
    await expect(save(storage, developer, { base, changes: [{ path: bad, blob: "a".repeat(64) }] })).rejects.toMatchObject(refused);
  },
);

test("a symbolic link is refused", async () => {
  await rm(path.join(root, "content/pages"), { recursive: true });
  await cp("content/pages", path.join(root, "elsewhere"), { recursive: true });
  await symlink(path.join(root, "elsewhere"), path.join(root, "content/pages"));
  const link = { path: "content/pages/about.json", content: "{}" };
  await expect(storage.commit({ base: await storage.head(), changes: [link], message: "", editedBy: "" })).rejects.toMatchObject({ code: "invalid-path" });
});

test("when the third of five files cannot be written, none has changed", async () => {
  const base = await storage.head();
  const changes = await Promise.all([HOME, "content/pages/terms.json"].map((file) => change(file, rename)));
  changes.push(await change("content/text/en.json", (json) => (json.text.new = "x")));
  changes.push(await change("content/site.json", (json) => (json.name = "New")), await change("content/pages/privacy.json", rename));
  await chmod(path.join(root, "content/text"), 0o555);
  await expect(save(storage, developer, { base, changes })).rejects.toThrow(/EACCES|EPERM/);
  expect(await storage.head()).toBe(base);
  expect((await readdir(path.join(root, "content/pages"))).filter((file) => file.endsWith(".tmp"))).toEqual([]);
});

test("one invalid file among three stops all three", async () => {
  const base = await storage.head();
  const changes = [await change(HOME, rename), await change("content/site.json", (json) => (json.email = "nope")), await change("content/pages/terms.json", rename)];
  await expect(save(storage, developer, { base, changes })).rejects.toMatchObject({ code: "invalid-content", problems: [{ path: "content/site.json" }] });
  expect(await storage.head()).toBe(base);
});

test("an old revision is a conflict", async () => {
  const base = await storage.head();
  await save(storage, developer, { base, changes: [await change(HOME, rename)] });
  await expect(save(storage, developer, { base, changes: [await change("content/pages/terms.json", rename)] })).rejects.toMatchObject({ code: "content-changed" });
});

test("fixed pages cannot be deleted, by developers either", async () => {
  await expect(save(storage, developer, { base: await storage.head(), changes: [{ path: "content/pages/terms.json", deleted: true }] })).rejects.toMatchObject({ code: "invalid-content" });
});

test("a photo appears only once a save names it, and stays while something uses it", async () => {
  const { blob } = await storage.putImage(Buffer.from("photo"));
  const file = "public/images/cookie-0a1b2c3d4e.webp";
  expect((await storage.readAll()).images).not.toContain(file);
  const image = { src: file.slice(6), alt: {}, decorative: true, width: 1, height: 1 };
  const use = await change(HOME, (json) => (json.modules[0].props.image = image));
  const { revision } = await save(storage, developer, { base: await storage.head(), changes: [use, { path: file, blob }] });
  expect(Buffer.from((await storage.readImage(file))!).toString()).toBe("photo");
  await expect(save(storage, developer, { base: revision, changes: [{ path: file, deleted: true }] })).rejects.toMatchObject({ code: "invalid-content", problems: [{ path: HOME }] });
  const drop = await change(HOME, (json) => (json.modules[0].props.image = null));
  await save(storage, developer, { base: revision, changes: [drop, { path: file, deleted: true }] });
  expect(await storage.readImage(file)).toBeNull();
  await expect(save(storage, developer, { base: await storage.head(), changes: [{ path: file, blob: "b".repeat(64) }] })).rejects.toMatchObject({ code: "photo-missing" });
});

test("an owner cannot change or remove a lock by hand; a developer can", async () => {
  const lock = await change(HOME, (json) => (json.modules[0].props.locks = { settings: ["image"] }));
  const { revision: base } = await save(storage, developer, { base: await storage.head(), changes: [lock] });
  const withoutPhoto = await change(HOME, (json) => (json.modules[0].props.image = null));
  const withoutLock = await change(HOME, (json) => delete json.modules[0].props.locks);
  await expect(save(storage, owner, { base, changes: [withoutPhoto] })).rejects.toMatchObject({ code: "locked" });
  await expect(save(storage, owner, { base, changes: [withoutLock] })).rejects.toMatchObject({ code: "locked" });
  await save(storage, developer, { base, changes: [withoutPhoto] });
});

test("nothing is saved over content of a newer format", async () => {
  await mkdir(path.join(root, "content"), { recursive: true });
  const { writeFile } = await import("node:fs/promises");
  await writeFile(path.join(root, "content/site.json"), serialize({ schemaVersion: 9 }));
  await expect(save(storage, developer, { base: await storage.head(), changes: [] })).rejects.toMatchObject({ code: "release-in-progress" });
});
