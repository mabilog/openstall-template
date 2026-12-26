import { serialize } from "@/builder/content/files";
import type { ImageRef, Review } from "@/builder/content/schemas";

/** Reviews live in tests only. The sample store has none, so nobody takes an invented one for real. */
export const review = (id: string, productId: string, rating: Review["rating"], more: Partial<Review> = {}): Review => ({
  id, productId, rating, name: `Tester ${id}`, text: `Written for a test, by ${id}.`, language: "en", photos: [], createdAt: "2026-05-01", ...more,
});
/** A photo of the sample store. */
export const PHOTO: ImageRef = { src: "/images/ginger-snap.svg", alt: { en: "Photo from a tester’s review" }, decorative: false, width: 400, height: 400 };
export const reviewsFile = (reviews: Review[]): string => serialize({ schemaVersion: 1, reviews });
