import "server-only";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { del, get, list, put } from "@vercel/blob";
import { contentRoot } from "@/builder/content/read";
import { siteRole } from "@/builder/storage";
import { canStoreReviews } from "@/builder/store/review-form";
import { reviewInbox, type FileStore, type ReviewInbox } from "./inbox";

/** A folder that Git ignores, for a developer's computer. */
export const folderFiles = (folder: string): FileStore => ({
  names: () => readdir(folder).catch(() => []),
  read: (name) => readFile(path.join(folder, name)).catch(() => null),
  async write(name, bytes) {
    await mkdir(folder, { recursive: true });
    await writeFile(path.join(folder, name), bytes);
  },
  remove: (name) => rm(path.join(folder, name), { force: true }),
});

/** Vercel Blob, private: nobody can read these without the site's own key. The key comes from the environment. */
const blobFiles = (folder: string): FileStore => ({
  // 1,000 at a time, and never more than 200 are kept.
  names: async () => (await list({ prefix: `${folder}/` })).blobs.map(({ pathname }) => pathname.slice(folder.length + 1)),
  async read(name) {
    const found = await get(`${folder}/${name}`, { access: "private", useCache: false });
    return found?.stream ? new Uint8Array(await new Response(found.stream).arrayBuffer()) : null;
  },
  write: async (name, bytes) => void (await put(`${folder}/${name}`, Buffer.from(bytes), { access: "private", contentType: "application/zip", addRandomSuffix: false })),
  remove: (name) => del(`${folder}/${name}`),
});

/** null when this site has nowhere to keep them. QA and live each have their own folder, so a test never waits among real reviews. */
export function getInbox(): ReviewInbox | null {
  if (!canStoreReviews()) return null;
  const role = siteRole();
  return reviewInbox(role === "local" ? folderFiles(path.join(contentRoot(), ".reviews", role)) : blobFiles(role));
}
