import "server-only";
import sharp from "sharp";
import { isFromElsewhere, readBody } from "@/builder/auth/editor-route";
import { schemas } from "@/builder/content/schemas";
import { ApiError } from "@/builder/storage/errors";
import { MAX_PHOTO, MAX_PHOTO_SIDE, MOST_PHOTOS, TRAP_FIELD } from "@/builder/store/review-form";
import { newReviewId, type ReviewInbox } from "./inbox";

const MOST_PIXELS = 25_000_000;
const words = schemas.reviews.shape.reviews.element.pick({ productId: true, rating: true, name: true, text: true, language: true });

const isPhoto = (bytes: Buffer) =>
  bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])) || bytes.subarray(1, 4).toString("latin1") === "PNG" || (bytes.subarray(0, 4).toString("latin1") === "RIFF" && bytes.subarray(8, 12).toString("latin1") === "WEBP");

/** Written again from its pixels. That proves it is a photo, and leaves behind where it was taken and anything hidden in it. */
async function cleanPhoto(file: File): Promise<Uint8Array> {
  const refuse = (reason: string) => new ApiError("invalid-content", reason, [{ path: "photos", message: reason }]);
  const bytes = Buffer.from(await file.arrayBuffer());
  // Looked at first, so that nothing else, such as an SVG, reaches the library's many other readers.
  if (!isPhoto(bytes)) throw refuse("Only JPEG, PNG and WebP photos");
  const photo = sharp(bytes, { limitInputPixels: MOST_PIXELS });
  const { width, height } = await photo.metadata().catch(() => {
    throw refuse("Not a photo");
  });
  if (Math.max(width, height) > MAX_PHOTO_SIDE) throw refuse(`At most ${MAX_PHOTO_SIDE} px on the long side`);
  for (const quality of [82, 60]) {
    const written = await photo.clone().rotate().webp({ quality }).toBuffer().catch(() => {
      throw refuse("The photo is damaged");
    });
    if (written.byteLength <= MAX_PHOTO) return new Uint8Array(written);
  }
  throw refuse("The photo is too large");
}

type Place = { inbox: ReviewInbox | null; isInStore: (productId: string) => Promise<boolean>; now?: Date };

/**
 * The one thing a stranger can write. It only ever adds to the waiting list: nothing here knows Git, the draft or the
 * content. The order of the checks is that of docs/tasks/5-8-write-a-review.md, cheapest first.
 */
export async function receiveReview(request: Request, { inbox, isInStore, now = new Date() }: Place): Promise<void> {
  if (isFromElsewhere(request)) throw new ApiError("not-allowed", "The request came from another site");
  const body = await readBody(request);
  const form = await new Response(new Uint8Array(body), { headers: { "content-type": request.headers.get("content-type") ?? "" } }).formData().catch(() => {
    throw new ApiError("invalid-request", "The body is not a form");
  });
  const photos = form.getAll("photos").filter((photo) => typeof photo !== "string");
  if (photos.some(({ size }) => size > MAX_PHOTO)) throw new ApiError("too-large", "A photo may be at most 1 MB");
  if (photos.length > MOST_PHOTOS) throw new ApiError("invalid-request", `At most ${MOST_PHOTOS} photos`);
  // A program filled the hidden box. Told that it worked, it has no reason to try another way.
  if (form.get(TRAP_FIELD)) return;

  const text = (name: string) => String(form.get(name) ?? "").replace(/\r\n?/g, "\n").replace(/[^\P{Cc}\n]/gu, "").trim();
  const read = words.safeParse({ productId: text("productId"), rating: Number(text("rating")), name: text("name").replace(/\n/g, " "), text: text("text"), language: text("language") });
  if (!read.success) throw new ApiError("invalid-content", "A field is wrong", read.error.issues.map(({ path, message }) => ({ path: path.join("."), message })));
  if (!(await isInStore(read.data.productId))) throw new ApiError("invalid-content", "No such product", [{ path: "productId", message: "is not in the store" }]);
  const cleaned: Uint8Array[] = [];
  // One at a time, so that three large photos are never in memory at once.
  for (const photo of photos) cleaned.push(await cleanPhoto(photo));

  const closed = new ApiError("reviews-closed", "Nowhere to keep reviews");
  if (!inbox) throw closed;
  const result = await inbox.add({ id: newReviewId(now), ...read.data, createdAt: now.toISOString().slice(0, 10) }, cleaned).catch((error: unknown) => {
    // Only the kind of error. What the shopper wrote does not belong in a log.
    console.error("A review could not be kept:", error instanceof Error ? error.name : "unknown");
    throw closed;
  });
  if (result === "full") throw new ApiError("reviews-full", "Too many reviews are waiting");
}
