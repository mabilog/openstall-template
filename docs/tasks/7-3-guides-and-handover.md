# 7.3 Guides and the handover test

**Goal:** prove that a developer and an owner can each do their part without help.

**Depends on:** 7.1, 7.2, 3.5, 3.7, 4.5
**Read first:** `context/product.md`, `questions.md` (9)

## Guides to write

| Guide | For | Covers |
| --- | --- | --- |
| `README.md` | Everyone, recruiters included | What it is, pictures, what stands out, features, start in five minutes, how it was built, what it does not do yet, licence |
| `docs/add-a-module.md` | Developer | A full example, step by step, with translations and a lock |
| `docs/going-live.md` | Developer | GitHub, Vercel, Google, storage for reviews, every environment variable, first deployment |
| `docs/releasing.md` | Developer | Move code from QA to production, from task 3.5 |
| `docs/updating.md` | Developer | Move a store to a newer template by export and import |
| `docs/owner-guide.md` | Owner | Edit, translate, products, reviews, save, publish, restore. English and French, with pictures. Say that a published review stays in Git's history after it is deleted, that prices in an order email are unconfirmed, and that the legal pages are examples and not legal advice; Shop, Before launch lists what to replace |


## Handover test

The owner tester signs in with the test Gmail account. The tester must still be someone other than the project’s owner who does not code, because the test is about the person and not the account.

Give each person only the guide and the task. Watch, take notes, and do not help.

| Person | Task |
| --- | --- |
| A developer who has not seen the project | Add a module with a photo, translated text and one of their own settings |
| An owner who does not code | Sign in, change the hero's text and photo, translate it, hide a module on mobile, change a price, save, publish, see it live, approve one review with a photo and reject another, then go back to the earlier version |

Write what stopped them in `docs/handover-results.md`. Fix what blocked anyone and test that part again.

## Before the repository goes public

- [ ] No secrets, emails or private addresses anywhere in the Git history. The template has no history and passes. This repository holds an email address, so it stays private
- [x] Licences for fonts, icons and images are included
- [x] No Shopify code, images or text
- [x] No email address in any commit message from the editor
- [x] A security review of sign-in, of the save, publish, image and review routes, and of import

## Checks

- [ ] Every claim and number in the README is true on the day it is published
- [ ] **(person)** the project’s owner has written the personal parts, and picked the pictures and the demo address
- [ ] **(person)** Both people finish without help
- [ ] **(person)** The owner never needs GitHub, Vercel or a text file
- [x] Every row of "Decisions that shape everything" in `context/product.md` works, or what is missing is written in `docs/handover-results.md`
