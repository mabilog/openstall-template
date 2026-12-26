# 3.2 Save to GitHub

**Goal:** Save makes one commit on the `qa` branch and never touches the live site.

**Depends on:** 3.1, 2.4
**Read first:** `context/architecture.md`, `questions.md` (11)

## Setup a person must do first

A fine-grained GitHub token limited to this repository, with read and write access to Contents only. It must belong to the person who owns the Vercel account, or the free plan will not deploy the commit.

## Steps

1. `builder/storage/github.ts` implements `Storage`. Settings: `GITHUB_TOKEN`, `GITHUB_REPOSITORY`, `CONTENT_BRANCH` (`qa`) and `LIVE_BRANCH` (`main`). They are the same on both sites.
2. The branches come from the server's settings, never from the request. This class writes to `CONTENT_BRANCH` only.
3. `putImage` creates a Git blob and returns its ID.
4. `commit`: read the branch's latest commit, create a tree on top of it with the changed files, create a commit, move the branch without forcing.
5. Commit message: `Content: Home, About`, then a blank line and `Edited-by: <name>`, using the name on the Google account. Never put an email address in Git; it stays there when the repository becomes public.
6. Do not set the commit's author. GitHub then uses the token's owner, which the Vercel free plan needs in order to deploy.
7. Opening the editor reads content from `CONTENT_BRANCH`, never from the running build. The live site's build holds published content, which may be far behind.
8. If the content on `qa` has a newer format than this builder knows, a release is under way. Open the editor read-only with "The developer is updating the store. Try again later", and refuse saves with `release-in-progress`.

## When somebody else changed something

- Compare the files under `content/` and `public/images/` between the draft's starting commit and the branch's latest commit.
- If none changed (for example, a developer pushed code only), save on top of the latest commit.
- If any changed, refuse with 409 and list the files.
- If the branch moves between reading and writing, GitHub refuses the move. Read again and retry once, with the same comparison.

## Watch for

- Always give the existing tree as the base. Without it the commit would delete every other file.
- Deleting a file that does not exist is an error at GitHub. Check first.
- Blobs not yet in a commit may be cleaned up by GitHub. If one is missing at save time, ask the browser to send the photo again.
- Token expired, rate limit, GitHub down: one clear message each, and the draft is kept.
- The name in `Edited-by` is typed by a person. Remove line breaks, so nobody can add false lines to a message.
- Do not protect `qa` or `main` with "require a pull request". The editor commits to both directly.
- Photos on `qa` that are not published yet are not on the live site. In the editor, load photos through a signed-in route that reads them from `qa`, and cache by file name.

## Checks

- [ ] Saving three files and two photos makes exactly one commit, and nothing else changes in the repository
- [ ] A save changes nothing on `main`
- [ ] A photo that is on `qa` and not on `main` is served by the editor's signed-in photo route, tested with a fake GitHub
- [ ] A second editor with old content gets 409 and keeps their draft
- [ ] A code-only push between opening and saving does not block the save
- [ ] A request naming another branch or repository has no effect
- [ ] Tests run against a separate test repository or a fake GitHub, never the real store
