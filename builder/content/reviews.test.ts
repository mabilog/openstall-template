import { expect, test } from "vitest";
import { ratingFor } from "@/builder/catalog/ratings";
import { formatRating, roundRating } from "@/builder/store/stars";
import { aboutProduct, buildStoreData } from "@/builder/store/store-data";
import { productData } from "@/builder/store/structured-data";
import { contentOf, starter } from "@/tests/helpers/content";
import { PHOTO, review, reviewsFile } from "@/tests/helpers/reviews";
import { checkContent } from "./check";
import { findReviewEdits, lostReviewPhotos, REVIEWS } from "./reviews";

const all = [review("a", "chocolate-chip", 5, { createdAt: "2026-01-01" }), review("b", "chocolate-chip", 4, { createdAt: "2026-03-01" }), review("c", "chocolate-chip", 4, { text: "</script><script>alert(1)</script>" }), review("d", "ginger-snap", 1)];

test("the rating of no reviews, of one, and of a mix", () => {
  expect(ratingFor([], "chocolate-chip")).toEqual({ count: 0, average: 0, stars: [0, 0, 0, 0, 0] });
  expect(ratingFor(all, "ginger-snap")).toEqual({ count: 1, average: 1, stars: [1, 0, 0, 0, 0] });
  const { average, ...rest } = ratingFor(all, "chocolate-chip");
  expect(rest).toEqual({ count: 3, stars: [0, 0, 0, 2, 1] });
  // Rounded only when it is shown.
  expect(average).toBeCloseTo(4.3333, 4);
  expect([formatRating(average, "en"), formatRating(average, "fr"), formatRating(4, "en"), roundRating(average)]).toEqual(["4.3", "4,3", "4", 4.3]);
});

test("the store has a product's own reviews, newest first, and search engines hear of them only when the page shows them", async () => {
  const { files, images } = await starter();
  const content = contentOf({ ...files, [REVIEWS]: reviewsFile(all) });
  const store = aboutProduct(buildStoreData(content), content, "chocolate-chip");
  expect(store.reviews.map(({ id }) => id)).toEqual(["c", "b", "a"]);
  expect(Object.keys(store.ratings).sort()).toEqual(["chocolate-chip", "ginger-snap"]);
  const [chocolate, oat] = store.products;
  const text = productData(store, chocolate!, true);
  expect(text).not.toContain("<");
  expect(JSON.parse(text)).toMatchObject({ aggregateRating: { ratingValue: 4.3, reviewCount: 3 }, review: [{ author: { name: "Tester c" }, reviewRating: { ratingValue: 4 } }, {}, {}] });
  expect(productData(store, chocolate!, false)).not.toContain("aggregateRating");
  expect(productData(aboutProduct(store, content, oat!.id), oat!, true)).not.toContain("aggregateRating");
  // The reviews of a deleted product stay in the file, and are named.
  expect(checkContent({ ...content, products: content.products.slice(1) }, images).filter(({ path }) => path === REVIEWS)).toHaveLength(3);
});

test("a saved review can lose a photo or go, and nothing in it can change", () => {
  const other = { ...PHOTO, src: "/images/other.svg" };
  const before = [review("a", "p", 5, { photos: [PHOTO, other] }), review("b", "p", 1)];
  const [a, b] = before as [(typeof before)[0], (typeof before)[0]];
  expect(findReviewEdits(before, [{ ...a, photos: [other] }, review("new", "p", 3)])).toEqual([]);
  for (const change of [{ rating: 4 as const }, { name: "Someone" }, { text: "Something else entirely" }, { productId: "q" }, { createdAt: "2026-06-01" }, { photos: [{ ...PHOTO, src: "/images/new.svg" }] }]) {
    expect(findReviewEdits(before, [{ ...a, ...change }, b])).toMatchObject([{ path: REVIEWS, message: expect.stringContaining("a:") }]);
  }
});

test("photos go with their review, unless something else shows them", async () => {
  const { files } = await starter();
  const content = contentOf(files);
  const mine = { ...PHOTO, src: "/images/from-a-shopper.webp" };
  // The sample store shows PHOTO on a product.
  expect(lostReviewPhotos([review("a", "p", 5, { photos: [PHOTO, mine] })], content)).toEqual(["public/images/from-a-shopper.webp"]);
  expect(lostReviewPhotos([review("a", "p", 5, { photos: [mine] })], { ...content, reviews: [review("b", "p", 5, { photos: [mine] })] })).toEqual([]);
});
