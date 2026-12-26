import { allImages, cssImages } from "./check";
import { imagePath } from "./files";
import type { Problem } from "./parse";
import type { Content, Review } from "./schemas";

export const REVIEWS = "content/reviews.json";

/** Nobody may change what a shopper wrote. A review, or one of its photos, can only be deleted. */
export function findReviewEdits(before: Review[], after: Review[]): Problem[] {
  return after.flatMap(({ photos, ...words }) => {
    const saved = before.find(({ id }) => id === words.id);
    if (!saved) return [];
    const { photos: savedPhotos, ...savedWords } = saved;
    const isSame =
      Object.entries(savedWords).every(([key, value]) => words[key as keyof typeof words] === value) &&
      photos.every((photo) => savedPhotos.some((known) => JSON.stringify(known) === JSON.stringify(photo)));
    return isSame ? [] : [{ path: REVIEWS, message: `${words.id}: a review cannot be changed, only deleted`, level: "error" as const }];
  });
}

/** Files of review photos that nothing shows any more, such as "public/images/a.webp". They go with their review. */
export function lostReviewPhotos(before: Review[], after: Content): string[] {
  const used = new Set([...allImages(after).map(({ image }) => image.src), ...cssImages(after).map(({ src }) => src)]);
  return [...new Set(before.flatMap(({ photos }) => photos.map(({ src }) => src)))].filter((src) => !used.has(src)).map(imagePath);
}
