import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { lstat, mkdir, readFile, realpath, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { isImagePath } from "@/builder/content/files";
import { readContentFiles } from "@/builder/content/read";
import { ApiError } from "./errors";
import type { Storage } from "./types";

const hash = (bytes: Uint8Array | string) => createHash("sha256").update(bytes).digest("hex");

/** Saves to this computer's own files. For development only. */
export function localStorage(root: string): Storage {
  const waiting = path.join(root, ".openstall", "photos");
  let last: Promise<unknown> = Promise.resolve();

  async function readAll() {
    const { files, images } = await readContentFiles(root);
    const photos = await Promise.all(images.map(async (image) => `${image} ${hash(await readFile(path.join(root, image)))}`));
    const texts = Object.entries(files).map(([file, text]) => `${file} ${hash(text)}`);
    return { revision: hash([...texts, ...photos].sort().join("\n")), files, images };
  }

  /** The real place of a file, refusing anything a symbolic link would lead elsewhere. */
  async function target(file: string): Promise<string> {
    const full = path.resolve(root, file);
    const folder = path.dirname(full);
    await mkdir(folder, { recursive: true });
    const realFolder = path.join(await realpath(root), path.relative(root, folder));
    const isLink = await lstat(full).then((stat) => stat.isSymbolicLink(), () => false);
    if (isLink || (await realpath(folder)) !== realFolder) throw new ApiError("invalid-path", `${file} is a symbolic link`);
    return full;
  }

  async function write({ base, changes }: Parameters<Storage["commit"]>[0]) {
    if ((await readAll()).revision !== base) throw new ApiError("content-changed", "The files changed since the editor opened them");
    const ready: { temporary: string; final: string }[] = [];
    const removed: string[] = [];
    try {
      for (const change of changes) {
        const final = await target(change.path);
        if ("deleted" in change) {
          removed.push(final);
          continue;
        }
        const bytes = "content" in change ? change.content : await waitingPhoto(change.blob);
        const temporary = path.join(path.dirname(final), `.${randomUUID()}.tmp`);
        ready.push({ temporary, final });
        await writeFile(temporary, bytes);
      }
    } catch (error) {
      await Promise.all(ready.map(({ temporary }) => rm(temporary, { force: true })));
      throw error;
    }
    for (const { temporary, final } of ready) await rename(temporary, final);
    for (const file of removed) await rm(file, { force: true });
    return { revision: (await readAll()).revision };
  }

  async function waitingPhoto(blob: string) {
    const photo = /^[0-9a-f]{64}$/.test(blob) ? await readFile(path.join(waiting, blob)).catch(() => null) : null;
    if (!photo) throw new ApiError("photo-missing", "Send the photo again");
    return photo;
  }

  return {
    readAll,
    head: async () => (await readAll()).revision,
    changedSince: async (revision) => ((await readAll()).revision === revision ? [] : null),
    async putImage(bytes) {
      const blob = hash(bytes);
      await mkdir(waiting, { recursive: true });
      await writeFile(path.join(waiting, blob), bytes);
      return { blob };
    },
    readImage: async (file) => (isImagePath(file) ? readFile(path.join(root, file)).catch(() => null) : null),
    commit(input) {
      const result = last.then(() => write(input));
      last = result.catch(() => undefined);
      return result;
    },
    history: async () => [],
  };
}
