# 5.7 Show reviews

**Goal:** a product page shows its reviews with stars, text and photos.

**Depends on:** 5.4, 2.4, 3.6, 3.4, 3.7
**Read first:** `context/content-format.md` (`Review`), `context/writing-a-module.md`, `questions.md` (12)

This task shows reviews that are already in `content/reviews.json`. Task 5.8 adds the form that fills it.

## Parts

| Part | Where | Shows |
| --- | --- | --- |
| Product reviews module | Product template only | Average, number of reviews, a bar for each star count, the reviews |
| Rating block | Inside Product details | Stars, average and count. A press moves to the reviews |
| Stars on product cards | Theme setting, off by default | Stars and count |

A review shows its stars, name, date, text and up to three photos. Module settings: heading, how many to show first (3 to 12), show the bars, show photos.

## Steps

1. The schema for `content/reviews.json`. A missing file means no reviews, so older stores keep working.
2. A pure function `ratingFor(reviews, productId)` in `builder/catalog/`, returning the count, the average and the number for each star. Round the average to one decimal only when showing it.
3. Add `ratings` (every product) and `reviews` (the current product only) to `StoreData`, on store pages and in the editor.
4. One `Stars` component, shared with the Testimonials module in task 6.2.
5. The module and block above. Reviews are newest first, with "Show more" for the rest.
6. A photo opens larger in a `<dialog>`, with next, previous and close.
7. Add `aggregateRating` and `review` to the product's structured data, only when the product has a review and the module is on the page.
8. A Reviews screen in the editor: every review, filtered by product and stars, with Delete for a review or one of its photos. Changes go into the draft, then Save and Publish as usual.

## Watch for

- Review text comes from strangers. Show it as plain text. Never as HTML, never with clickable links.
- The stars, name and text of a saved review cannot be edited by anyone. The server refuses a save that changes them for an existing review ID. Deleting is allowed.
- A review keeps the language it was written in and shows on both the English and French pages, with the right `lang`.
- Screen readers hear "4 out of 5 stars" once, not five separate stars. Stars must not rely on colour alone.
- With no reviews: the module says "No reviews yet", and the block and card stars are hidden. Never show 0 stars.
- Deleting a product keeps its reviews in the file, unseen, and `checkContent()` warns. Duplicating a product does not copy its reviews.
- This task changes "Restore the whole store" (3.4) and "Go back to the previous live version" (3.7) so they keep the current `reviews.json` and the photos it uses. Otherwise a review removed on request would come back.
- Never invent reviews, not even as samples. Tests use their own data outside `content/`.

## Checks

- [x] Unit tests for `ratingFor`: no reviews, one, and a mix
- [x] A review holding `<script>` and a web address shows both as plain text
- [x] A hand-written save that changes the stars of an existing review is refused
- [x] The average on the page, on the card and in the structured data agree
- [x] A product with 40 reviews shows the chosen number first, and "Show more" works by keyboard
- [x] Going back to the previous live version leaves the reviews as they are
- [x] Module checklist in `context/writing-a-module.md`, with 0, 1 and 40 reviews

## Not in this task

Replies from the store, "helpful" votes, sorting or filtering for shoppers, and reviews of the store as a whole.
