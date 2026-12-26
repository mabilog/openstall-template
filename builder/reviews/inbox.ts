import "server-only";
import { randomBytes } from "node:crypto";
import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import type { Review } from "@/builder/content/schemas";

export type PendingReview = Omit<Review, "photos">;
export type Pending = { review: PendingReview; photos: Uint8Array[] };

/** Where reviews wait until somebody approves them. Private, and never in Git: Git would keep a rejected one forever. */
export interface ReviewInbox {
  add(review: PendingReview, photos: Uint8Array[]): Promise<"added" | "full">;
  /** Oldest first. */
  list(): Promise<{ id: string; createdAt: string }[]>;
  get(id: string): Promise<Pending | null>;
  remove(id: string): Promise<void>;
}

export const MOST_WAITING = 200;

/** The time and a random part. It is also the file's name, so finding one needs no list. */
export const newReviewId = (now: Date): string => `${now.getTime()}-${randomBytes(8).toString("hex")}`;
export const isReviewId = (id: string): boolean => /^\d{13}-[0-9a-f]{16}$/.test(id);

/** One file with everything, so a review is never half saved. The photos are compressed already. */
export const pack = (review: PendingReview, photos: Uint8Array[]): Uint8Array =>
  zipSync({ "review.json": strToU8(JSON.stringify(review)), ...Object.fromEntries(photos.map((photo, index) => [`${index}.webp`, photo])) }, { level: 0 });

export function unpack(zip: Uint8Array): Pending {
  const files = unzipSync(zip);
  const photos = Object.keys(files).filter((name) => name.endsWith(".webp")).sort();
  return { review: JSON.parse(strFromU8(files["review.json"]!)) as PendingReview, photos: photos.map((name) => files[name]!) };
}

/** What a place to keep files has to do. The rules above it are the same for every place. */
export type FileStore = {
  names(): Promise<string[]>;
  read(name: string): Promise<Uint8Array | null>;
  write(name: string, bytes: Uint8Array): Promise<void>;
  remove(name: string): Promise<void>;
};

export function reviewInbox(files: FileStore): ReviewInbox {
  const ids = async () => (await files.names()).filter((name) => name.endsWith(".zip")).map((name) => name.slice(0, -".zip".length)).filter(isReviewId).sort();
  return {
    async add(review, photos) {
      if ((await ids()).length >= MOST_WAITING) return "full";
      await files.write(`${review.id}.zip`, pack(review, photos));
      return "added";
    },
    list: async () => (await ids()).map((id) => ({ id, createdAt: new Date(Number(id.split("-")[0])).toISOString() })),
    async get(id) {
      const zip = isReviewId(id) ? await files.read(`${id}.zip`) : null;
      return zip && unpack(zip);
    },
    async remove(id) {
      if (isReviewId(id)) await files.remove(`${id}.zip`);
    },
  };
}
