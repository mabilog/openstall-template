import { randomUUID } from "node:crypto";
import { mkdir, readdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";

export const STORE = ".test-store";
/** A fixed store for tests, so editing the real content never breaks them. */
export const SAMPLE = "tests/sample-store";

/** Puts a whole file in place at once: the running server may read it at any moment, and must never see half of it. */
export async function writeStore(file: string, bytes: string | Uint8Array) {
  const temporary = path.join(path.dirname(file), `.${randomUUID()}.tmp`);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(temporary, bytes);
  await rename(temporary, file);
}

const filesIn = async (folder: string) =>
  (await readdir(folder, { recursive: true, withFileTypes: true }).catch(() => [])).filter((entry) => entry.isFile()).map((entry) => path.relative(folder, path.join(entry.parentPath, entry.name)));

/** Tests save to a copy, never to the sample itself. The copy is never empty, not even for a moment. */
export default async function resetStore() {
  // Photos first, because the content names them.
  const sample = (await filesIn(SAMPLE)).filter((file) => /^(content|public\/images)\//.test(file)).sort().reverse();
  for (const file of sample) await writeStore(path.join(STORE, file), await readFile(path.join(SAMPLE, file)));
  const extra = (await filesIn(STORE)).filter((file) => !sample.includes(file)).sort();
  for (const file of extra) await rm(path.join(STORE, file), { force: true });
}
