# 3.5 Local, QA and production

**Goal:** three separate environments, and code releases that never publish, change or lose an owner's content.

**Depends on:** 3.2
**Read first:** `context/architecture.md`, `questions.md` (4, 11)

## Setup a person must do first

A Vercel account linked to the same GitHub account, and the project imported into it.

## Environments

| | Local | QA | Production |
| --- | --- | --- | --- |
| Branch | any | `qa` | `main` |
| Shows | Files on disk | Saved content, and new code being tested | Published content and released code |
| Save writes to | disk | `qa` | `qa` |
| Publish | off | off | copies content to `main` |
| Address | localhost | fixed address for the `qa` branch | the live address |
| Who can open it | the developer | developers, and one outside person if invited | everyone; `/editor` needs sign-in |
| Search engines | - | blocked | allowed |

## Steps

1. Environment variables for QA and production, including the Google settings and `SITE_ROLE` (`qa` or `live`), which turns Publish on or off.
2. On QA: Vercel's protection on, `noindex` on every page, and a "QA" mark in a strong colour in the editor.
3. Turn off automatic deployments for other branches, to stay inside 100 a day.
4. The release scripts below, and a GitHub Action that runs the check on pull requests into `main`.
5. A written release guide in `docs/releasing.md`.

## Two different ways to the live site

| | Publish | Release |
| --- | --- | --- |
| Moves | Content and photos | Code, and format changes to content |
| Who | Owner or developer | Developer |
| Where | The editor (task 3.7) | Git, with the scripts below |

## Releasing code

`qa` may hold content the owner has saved and not published. Merging `qa` into `main` directly would publish it. So:

1. Merge the code into `qa`. If it changes a content format, run the migrations on `qa` in the same commit. The live editor now pauses by itself (task 3.2).
2. Test on the QA site.
3. `npm run release:prepare`: creates a release branch from `qa`, replaces `content/` and `public/images/` with the versions from `main`, runs the migrations on them, and opens a pull request into `main`.
4. The check compares the content with `main` after the same migrations, and fails on any other difference. Merge when it passes.
5. `npm run release:finish`: merges `main` back into `qa` and keeps `qa`'s own content, because it may still be waiting to be published.

If someone publishes between steps 3 and 4, the check fails on the merged result and says to prepare again.

## Watch for

- A migration and the code that needs it must go live together.
- Keep a release short. While formats differ, owners cannot save.
- Step 5 must never replace `qa`'s content with `main`'s. That would delete saved work.
- Google's return address for QA must match exactly, so use the fixed branch address and not the one that changes with each deployment.
- Vercel's protection on the free plan lets in one person from outside the account.
- Free plan terms: check them before a store takes real orders.

## Checks

- [ ] The release scripts have tests on a temporary Git repository, with an owner's save and a publish made at each step
- [ ] After a release, saved but unpublished content is still on `qa` and still not on `main`
- [ ] Published content is the same before and after a release, apart from the migrations
- [ ] The action fails when a pull request changes `content/` by hand
- [x] **(person)** A save shows on QA and not on the live site
- [x] **(person)** QA asks for a Vercel sign-in and sends `noindex`
