import { openDB, type DBSchema } from "idb";

/** Changed files only. null means the file is deleted. */
export type DraftFiles = Record<string, string | null>;
export type Draft = { base: string; files: DraftFiles };
/** A new photo, by its path. `blob` is set once it has been sent. */
export type DraftPhoto = { path: string; file: Blob; blob?: string };

interface Schema extends DBSchema {
  draft: { key: "site"; value: Draft };
  photos: { key: string; value: DraftPhoto };
}

const open = () =>
  openDB<Schema>("openstall", 1, {
    upgrade(db) {
      db.createObjectStore("draft");
      db.createObjectStore("photos", { keyPath: "path" });
    },
  });
let database: ReturnType<typeof open> | undefined;
const db = () => (database ??= open());

export async function readDraft(): Promise<{ draft: Draft | null; photos: DraftPhoto[] }> {
  const [draft, photos] = await Promise.all([(await db()).get("draft", "site"), (await db()).getAll("photos")]);
  return { draft: draft ?? null, photos };
}

export async function writeDraft(draft: Draft | null): Promise<void> {
  if (draft) await (await db()).put("draft", draft, "site");
  else await (await db()).delete("draft", "site");
}

export async function writePhoto(photo: DraftPhoto): Promise<void> {
  await (await db()).put("photos", photo);
}

export async function deletePhotos(paths: string[]): Promise<void> {
  const transaction = (await db()).transaction("photos", "readwrite");
  await Promise.all([...paths.map((path) => transaction.store.delete(path)), transaction.done]);
}
