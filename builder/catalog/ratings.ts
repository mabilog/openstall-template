import type { Review } from "@/builder/content/schemas";

export type Rating = {
  count: number;
  /** 0 when there are no reviews. Round it only when showing it. */
  average: number;
  /** How many reviews gave 1, 2, 3, 4 and 5 stars. */
  stars: [number, number, number, number, number];
};

export function ratingFor(reviews: Pick<Review, "productId" | "rating">[], productId: string): Rating {
  const ratings = reviews.filter((review) => review.productId === productId).map(({ rating }) => rating);
  const stars: Rating["stars"] = [0, 0, 0, 0, 0];
  for (const rating of ratings) stars[rating - 1]!++;
  return { count: ratings.length, average: ratings.length === 0 ? 0 : ratings.reduce<number>((sum, rating) => sum + rating, 0) / ratings.length, stars };
}
