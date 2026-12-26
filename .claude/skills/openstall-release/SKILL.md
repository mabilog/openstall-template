---
name: openstall-release
description: Release Openstall code from qa to main with the release scripts (release:prepare, release:check, release:finish). Use only when the developer asks to release or ship code to the live site. Never publishes owner content. Manual only, because it pushes branches and opens pull requests.
disable-model-invocation: true
---

# Openstall: release code

A release moves code from `qa` to `main` without moving owner content. Read `docs/releasing.md` and `docs/tasks/3-5-environments.md` before running anything. Never merge `qa` into `main` by hand: `qa` may hold saved content nobody has published yet, and that merge would publish it.

## Before you start

- Confirm with the person which release this is, and that the code is merged into `qa` and tested on the QA site. Pushing a branch and opening a pull request are outward-facing. Ask before the first push.
- The working folder must be clean. The scripts refuse to run otherwise and change nothing when they stop.
- If the release changes a content format, the migrated files must be in the same commit as the code. Until the release is live, the live editor refuses to save. Keep the release short.

## Steps

1. `npm run release:prepare`: creates a release branch from `qa` with the code, takes `content/` and `public/images/` from `main`, runs the migrations on them, pushes the branch, and names the pull request to open.
   On that branch, run `npm test` before you hand it over: the content and photos are those of the live site, so a test can fail that passes on `qa`.
2. Open that pull request into `main`. `gh` is not installed on the project’s owner's computer, so give the person the link. Checks run, including `npm run release:check`.
3. `release:check` compares the content with `main` after the same migrations, and fails on any other difference. If it failed because somebody published between steps 1 and 4, run `release:prepare` again. Do not edit the content by hand to make it pass.
4. Merge with a **merge commit**, not a squash. Re-run the release check just before merging, since somebody may have published since.
5. Run `npm run release:finish` straight away. It merges `main` back into `qa` and keeps `qa`'s own content. The next release needs this step.

## Never

- Do not publish, merge to `main`, or push to the live site yourself. Publishing is the owner's action in the editor.
- Do not replace `qa`'s content with `main`'s content. That deletes saved work.
- Do not let anyone publish between `release:prepare` and the merge.
- Do not change a file in `content/` to make `release:check` pass.

## Report

State which branch was made, the pull request, the state of each check, and whether `release:finish` ran. If a step was skipped, say so.
