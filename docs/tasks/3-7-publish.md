# 3.7 Publish

**Goal:** one button puts everything that is saved on the live site, after showing what will change.

**Depends on:** 3.3, 3.4, 3.5, 3.6
**Read first:** `context/architecture.md`, `questions.md` (11)

## What the person sees

1. After a save, the top bar says "3 saved changes not published" and Publish is on.
2. Publish opens a list: pages, products and store-wide parts that were added, changed or removed, each with who saved it last. Store-wide parts say so: "Header (every page)".
3. Each line can be opened side by side: live now, and after publishing.
4. "Publish now" confirms. The status goes to Publishing, then Live.
5. If there are unsaved changes, Publish first asks: "Save and publish", or "Publish without them".

## Steps

1. `builder/storage/publisher.ts` implements `Publisher` from `context/architecture.md`, on GitHub.
2. `GET /api/editor/publish`: the two commits and what differs.
3. `POST /api/editor/publish` with the two commits the person was shown:
   - Check the user, and that this is the live site.
   - Check that `qa` content and `main` are still what the person saw. If not, answer `content-changed` or `live-changed` and show the new list.
   - Run every content check again on the saved content. An item type this site's code does not have is an error here, `not-live-yet`, because the live site could not show it.
   - Create one commit on `main`: its own files, with `content/` and `public/images/` taken from `qa`, removals included.
4. Commit message: `Publish: Home, About`, a blank line, `Edited-by: <name>` and `Published-from: <qa commit>`.
5. "Go back to the previous live version", for the last 10 publishes. It changes the live site only. From task 5.7 on, it keeps the current reviews and their photos. The saved content stays, and shows again as not published.
6. "Drop saved changes": puts the live content in the draft, so the next Save makes `qa` match the live site.

## Watch for

- Take the files from `qa` by their Git IDs. Nothing needs to be sent from the browser or uploaded again.
- Never take anything outside the two folders. New code on `qa` must not reach `main` this way.
- The QA build of the same content may still be running. Allow publishing. If that build failed, refuse and say why.
- Vercel builds one site at a time on the free plan, so a publish straight after a save waits a little. Say so.
- Two people press Publish together: the second gets `live-changed`, not a second commit.
- When nothing differs, make no commit.
- Going back may bring an older content format. Run migrations first, and check the result like any other publish.
- A page removed by a publish leaves broken links in bookmarks. The list warns about removed pages.

## Checks

- [ ] After a publish, `content/` and `public/images/` are identical on both branches, and no other file on `main` changed
- [ ] With new code on `qa`, a publish moves none of it
- [ ] Content that uses a module only `qa` has is refused with a message that names the module and page
- [ ] A save made by someone else after the list was opened stops the publish and refreshes the list
- [ ] Going back restores the earlier live content, and the saved content on `qa` is unchanged
- [ ] The route refuses strangers, and refuses everyone on the QA site
- [x] **(person)** Change a page, save, check it on QA, publish, and see it live

## Not in this task

Publishing one page and holding back others, publishing at a set time, and approval by a second person.
