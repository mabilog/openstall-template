import { encode, photoCanvas, PhotoError, whiteBehind } from "./photo-canvas";
import { MAX_PHOTO, MAX_PHOTO_SIDE, TRAP_FIELD } from "./review-form";

/** Shrinks a photo until it may be sent. JPEG, which every browser can write. */
export async function shrinkPhoto(file: File): Promise<Blob> {
  const canvas = await photoCanvas(file, MAX_PHOTO_SIDE);
  whiteBehind(canvas);
  for (let quality = 0.85; quality > 0.2; quality -= 0.15) {
    const blob = await encode(canvas, "image/jpeg", quality);
    if (!blob) throw new PhotoError("broken");
    if (blob.size <= MAX_PHOTO) return blob;
  }
  throw new PhotoError("size");
}

export type NewReview = { productId: string; language: string; rating: number; name: string; text: string; trap: string; photos: Blob[] };

/** null when it arrived, or else why not. One request, so a review never arrives without its photos. */
export async function sendReview({ photos, trap, ...fields }: NewReview): Promise<null | "full" | "closed" | "failed"> {
  const form = new FormData();
  Object.entries({ ...fields, [TRAP_FIELD]: trap }).forEach(([name, value]) => form.set(name, String(value)));
  // Without the file's own name, which can say more than the shopper means to.
  photos.forEach((photo) => form.append("photos", photo, "photo.jpg"));
  const response = await fetch("/api/reviews", { method: "POST", body: form }).catch(() => null);
  if (response?.ok) return null;
  const answer = (await response?.json().catch(() => null)) as { error?: { code?: string } } | null | undefined;
  return answer?.error?.code === "reviews-full" ? "full" : answer?.error?.code === "reviews-closed" ? "closed" : "failed";
}
