import { mkdtemp, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { MAX_PHOTO, TRAP_FIELD } from "@/builder/store/review-form";

const blob = vi.hoisted(() => ({ list: vi.fn(), get: vi.fn(), put: vi.fn(), del: vi.fn() }));
vi.mock("@vercel/blob", () => blob);

import { folderFiles, getInbox } from ".";
import { MOST_WAITING, newReviewId, reviewInbox, unpack, type FileStore, type ReviewInbox } from "./inbox";
import { receiveReview } from "./receive";

const now = new Date("2026-12-24T15:00:00Z");
const words = { productId: "chocolate-chip", rating: "2", name: "Tester", text: "Written for\r\na test.", language: "fr" };
const colour = (width: number, height = 40) => sharp({ create: { width, height, channels: 3, background: "#c96" } });

let folder: string;
let inbox: ReviewInbox;
beforeEach(async () => {
  folder = path.join(await mkdtemp(path.join(tmpdir(), "openstall-reviews-")), "local");
  inbox = reviewInbox(folderFiles(folder));
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  Object.values(blob).forEach((mock) => mock.mockReset());
});

type Sent = { fields?: Record<string, string>; photos?: Uint8Array[]; headers?: Record<string, string>; to?: ReviewInbox | null };
/** Straight to the route, as somebody without our form would. */
const send = ({ fields = {}, photos = [], headers, to = inbox }: Sent = {}) => {
  const form = new FormData();
  Object.entries({ ...words, ...fields }).forEach(([name, value]) => form.set(name, value));
  photos.forEach((photo) => form.append("photos", new Blob([new Uint8Array(photo)], { type: "image/jpeg" }), "IMG_home.jpg"));
  const request = new Request("https://store.test/api/reviews", { method: "POST", body: form, headers });
  return receiveReview(request, { inbox: to, isInStore: async (id) => id === words.productId, now }).then(() => "ok", (error: { code?: string }) => error.code);
};
const only = async () => {
  const [entry] = await inbox.list();
  return (await inbox.get(entry!.id))!;
};

test("a review waits as one file, with its words as they were written", async () => {
  expect(await send({ photos: [await colour(60).jpeg().toBuffer(), await colour(70).png().toBuffer(), await colour(80).webp().toBuffer()] })).toBe("ok");
  const [name, ...others] = await readdir(folder);
  expect(others).toEqual([]);
  expect(name).toMatch(/^1798124400000-[0-9a-f]{16}\.zip$/);
  const { review, photos } = await only();
  expect(review).toEqual({ id: name!.replace(".zip", ""), productId: "chocolate-chip", rating: 2, name: "Tester", text: "Written for\na test.", language: "fr", createdAt: "2026-12-24" });
  expect(await Promise.all(photos.map(async (photo) => (({ format, width }) => [format, width])(await sharp(photo).metadata())))).toEqual([["webp", 60], ["webp", 70], ["webp", 80]]);
  await inbox.remove(review.id);
  expect(await readdir(folder)).toEqual([]);
});

test("a photo loses where it was taken, and nothing of the sent file is kept", async () => {
  const photo = await colour(60).withExif({ IFD0: { Copyright: "SECRET-OWNER" }, IFD3: { GPSLatitudeRef: "N", GPSLatitude: "45/1 30/1 0/1" } }).jpeg().toBuffer();
  expect((await sharp(photo).metadata()).exif).toBeDefined();
  expect(await send({ photos: [Buffer.concat([photo, Buffer.from("HIDDEN-AT-THE-END")])] })).toBe("ok");
  const [kept] = (await only()).photos;
  const { exif, xmp, iptc } = await sharp(kept).metadata();
  expect([exif, xmp, iptc]).toEqual([undefined, undefined, undefined]);
  const file = (await (await import("node:fs/promises")).readFile(path.join(folder, (await readdir(folder))[0]!))).toString("latin1");
  for (const secret of ["SECRET-OWNER", "HIDDEN-AT-THE-END", "IMG_home"]) expect(file).not.toContain(secret);
});

describe("refuses, and keeps nothing", () => {
  afterEach(async () => expect(await inbox.list()).toEqual([]));

  test.each([
    ["six stars", { rating: "6" }], ["half a star", { rating: "4.5" }], ["no stars", { rating: "" }], ["an unknown product", { productId: "gone" }], ["no name", { name: " " }],
    ["a long name", { name: "x".repeat(41) }], ["a short text", { text: "too short" }], ["a long text", { text: "x".repeat(2001) }], ["another language", { language: "de" }],
  ])("%s", async (_what, fields) => expect(await send({ fields })).toBe("invalid-content"));

  test("what is not a photo, or too large a one", async () => {
    const wrong = [
      Buffer.from("MZ this is a program"),
      Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>'),
      (await colour(60).jpeg().toBuffer()).subarray(0, 200),
      await colour(1601).jpeg().toBuffer(),
      // Small to send and huge to open.
      await colour(6000, 5000).png().toBuffer(),
      await colour(60).gif().toBuffer(),
    ];
    for (const photo of wrong) expect(await send({ photos: [photo] })).toBe("invalid-content");
    expect(await send({ photos: [Buffer.alloc(Math.round(MAX_PHOTO * 1.1))] })).toBe("too-large");
    expect(await send({ photos: Array.from({ length: 5 }, () => Buffer.alloc(MAX_PHOTO)) })).toBe("too-large");
    const small = await colour(60).jpeg().toBuffer();
    expect(await send({ photos: [small, small, small, small] })).toBe("invalid-request");
  });

  test("another website, and a program that fills in every box is told that it worked", async () => {
    expect(await send({ headers: { origin: "https://evil.test" } })).toBe("not-allowed");
    expect(await send({ fields: { [TRAP_FIELD]: "https://spam.test" } })).toBe("ok");
    const text = new Request("https://store.test/api/reviews", { method: "POST", body: "{}" });
    await expect(receiveReview(text, { inbox, isInStore: async () => true })).rejects.toMatchObject({ code: "invalid-request" });
  });

  test("when there is no storage, or it is over its limit, and logs none of the words", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await send({ to: null })).toBe("reviews-closed");
    const suspended: FileStore = { names: async () => Promise.reject(new Error(`Tester ${words.text}`)), read: async () => null, write: async () => {}, remove: async () => {} };
    expect(await send({ to: reviewInbox(suspended) })).toBe("reviews-closed");
    expect(JSON.stringify(log.mock.calls)).not.toMatch(/Tester|Written/);
  });
});

test("the list refuses number 201, and says so with a code of its own", async () => {
  const files = new Map<string, Uint8Array>();
  const memory: FileStore = { names: async () => [...files.keys()], read: async (name) => files.get(name) ?? null, write: async (name, bytes) => void files.set(name, bytes), remove: async (name) => void files.delete(name) };
  const full = reviewInbox(memory);
  for (let index = 1; index < MOST_WAITING; index++) files.set(`${newReviewId(now)}.zip`, new Uint8Array());
  expect(await send({ to: full })).toBe("ok");
  expect(await send({ to: full })).toBe("reviews-full");
  expect(files.size).toBe(MOST_WAITING);
});

test("an ID from outside cannot reach another file", async () => {
  for (const id of ["../../package", "1798124400000-../../../../etc", ""]) {
    expect(await inbox.get(id)).toBeNull();
    await inbox.remove(id);
  }
});

test("Vercel Blob: private, a folder for each site, and never an old copy", async () => {
  vi.stubEnv("NODE_ENV", "production");
  expect(getInbox()).toBeNull();
  vi.stubEnv("BLOB_READ_WRITE_TOKEN", "x");
  blob.list.mockResolvedValue({ blobs: [] });
  for (const [role, place] of [["live", "live"], ["qa", "qa"], ["", "qa"]] as const) {
    vi.stubEnv("SITE_ROLE", role);
    expect(await send({ to: getInbox() })).toBe("ok");
    expect(blob.list).toHaveBeenLastCalledWith({ prefix: `${place}/` });
    const [name, bytes, options] = blob.put.mock.lastCall!;
    expect(name).toMatch(new RegExp(`^${place}/1798124400000-[0-9a-f]{16}\\.zip$`));
    expect(options).toMatchObject({ access: "private", addRandomSuffix: false });
    expect(unpack(new Uint8Array(bytes)).review.name).toBe("Tester");
  }
  const id = newReviewId(now);
  blob.get.mockResolvedValue(null);
  expect(await getInbox()!.get(id)).toBeNull();
  expect(blob.get).toHaveBeenCalledWith(`qa/${id}.zip`, { access: "private", useCache: false });
  await getInbox()!.remove(id);
  expect(blob.del).toHaveBeenCalledWith(`qa/${id}.zip`);
});
