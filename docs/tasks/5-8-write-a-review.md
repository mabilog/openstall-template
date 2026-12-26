# 5.8 Write and approve reviews

**Goal:** a shopper sends a review with stars, text and photos, and it appears once the store approves it.

**Depends on:** 5.7, 3.7
**Read first:** `context/architecture.md`, `context/content-format.md` (`Review`), `questions.md` (12)

## Setup a person must do first

- A **private** Vercel Blob store, connected to the project for QA and production. It is included in Vercel's free plan.
- On production, one rate limit rule in Vercel's firewall: `POST /api/reviews`, 5 requests per 10 minutes per IP address. The free plan allows one such rule.

## The path of a review

```text
 Shopper sends   ->   waiting list      ->   owner approves   ->   Save, Publish
 the form             private storage        goes in the draft     on the live site
```

Approved reviews are ordinary content in Git. Only waiting ones live in private storage, so a rejected review is really deleted. Git would keep it forever.

## The form

At the end of the Product reviews module, behind a "Write a review" button.

| Field | Rule |
| --- | --- |
| Rating | 1 to 5 stars, required. Nothing is chosen at first |
| Name to show | 1 to 40 characters, required |
| Review | Text area, 10 to 2,000 characters, with a counter |
| Photos | Up to 3, optional. JPEG, PNG or WebP, shown small with a remove button. Each at most 1 MB once shrunk |

Below it: "Your name, review and photos will be public after the store checks them. Do not include private details." Never ask for an email address.

After sending: "Thank you. Your review will appear after the store checks it."

## Steps

1. The interface in `builder/reviews/`, with a version for Vercel Blob and one for a local folder, `.reviews/`, which Git ignores:

```ts
export interface ReviewInbox {
  add(review: PendingReview, photos: Uint8Array[]): Promise<"added" | "full">;
  list(): Promise<{ id: string; createdAt: string }[]>;
  get(id: string): Promise<{ review: PendingReview; photos: Uint8Array[] } | null>;
  remove(id: string): Promise<void>;
}
```

2. Each waiting review is one `.zip` with its text and photos, made with `fflate`, at `<role>/<time>-<random id>.zip`. `<role>` is `qa` or `live`, so test reviews never mix with real ones. One file means one upload and nothing half saved.
3. In the browser, shrink each photo to 1600 px on the long side, as a JPEG of at most 1 MB, lowering the quality until it fits. If a photo still does not fit, say so beside it and do not send it. Send everything in one request, under 4 MB.
4. `POST /api/reviews`, open to everyone. In this order:
   - Refuse a request from another website (`Origin`), one over 4 MB, and one with a photo over 1 MB. The 1 MB limit is for the proof of concept; it is one constant, so it is easy to raise.
   - A hidden field that people leave empty. If it is filled, answer as if it worked and store nothing.
   - Check the fields, and that the product exists and is active.
   - Read each photo with `sharp`, refusing more than 25 million pixels before decoding and more than 1600 px on the long side, and write it again as WebP. This proves it is a photo and removes location data. Keep none of the original bytes or its name.
   - Refuse with `reviews-full` when 200 are already waiting.
5. A "Waiting" tab on the Reviews screen from 5.7, with the number waiting shown in the editor's menu. Each one shows the product, stars, name, text, photos and date.
   - **Approve** adds the review and its photos to the draft. The owner may leave out a photo. They cannot change the stars, name or text.
   - **Reject** asks for a confirmation, then deletes it at once.
6. Signed-in routes to list, read and delete, as listed in `context/architecture.md`. Private photos are sent with `Cache-Control: private, no-store`.
7. An approved review stays in the waiting list until it is on `main`. Nothing is written to storage on approval. Each time the list loads, a review whose ID is in `reviews.json` on `qa` or in the draft shows "Approved, not published yet", and one whose ID is in `reviews.json` on `main` is deleted from storage. Closing the browser or discarding a draft therefore loses nothing.

## Watch for

- This is the first route a stranger can write to. It must never touch Git, the draft or `content/`, or start a deployment.
- Going over the free limits of Blob (1 GB, 2,000 uploads and listings a month) switches it off for 30 days. Then the form says "Reviews are closed for now" and the rest of the store works as before. Adding a review costs one upload and one listing.
- Without storage settings, hide the form in production and keep showing approved reviews. A fresh copy of the template must still run with no accounts.
- Approving must not depend on the stars. In the USA, a store may not hide reviews because they are negative while presenting them as all of its reviews. The Reject window lists fair reasons: spam, offensive, private details, not about this product.
- There are no orders yet, so nobody can prove they bought the product. Say "Reviews are checked before they appear. We do not confirm purchases." Never show "Verified buyer".
- An approved review stays in Git history after it is deleted from the site. Say so in the owner guide, since a shopper may ask for removal.
- Do not store IP addresses with reviews, and do not write names or text to the logs.
- iPhone photos may be HEIC. Check on a real iPhone that the file picker hands over a JPEG; if not, show which formats work.
- The form needs JavaScript. Without it, hide the button.
- In the editor's preview the form can be seen but sends nothing.
- Two owners may approve the same review. The review's ID is the same, so it is added once.

## Checks

- [x] A review with three photos goes from the form, through Approve, Save and Publish, to the product page
- [x] Before approval, neither the review nor its photos can be read without signing in
- [x] A rejected review is gone from storage and was never in Git
- [x] A photo with location data has none after sending, even when sent straight to the route without our form
- [x] A renamed `.exe`, an SVG, a 5 MB request, a 1.1 MB photo sent straight to the route, an unknown product, 6 stars and a request from another website are refused
- [x] The waiting list refuses number 201 and the form explains it
- [x] Approving, then discarding the draft, leaves the review waiting
- [x] The whole form works by keyboard and screen reader, errors included, in both languages
- [x] After a failed send, the text and photos are still in the form
- [ ] **(person)** Send a review with a photo from an iPhone and from an Android phone (iPhone done on 24 December 2026, Android not yet)
- [x] **(person)** The sixth review in ten minutes from one address is refused on production

## Not in this task

Emails about new reviews (the owner sees the number in the editor), proof of purchase, and reviews by people with accounts.
