# Openstall: rules for agents

Openstall is an open source storefront builder inside one Next.js project. Developers write modules in code. Site owners arrange, style and translate them in a visual editor at `/editor`. Content is JSON in Git; there is no database. Reviews waiting for approval are the one thing kept outside Git.

## How to work

Paths such as `context/architecture.md`, `tasks/...` and `questions.md` are under `docs/`.

0. Starting fresh? Read `docs/status.md` (where the project stands, which branch to use) and then `docs/map.md` (what is where, with diagrams). Look a file up in the map before you search for it.
1. Run `npm run task` for the next task, or open `docs/plan.md` and take the first one that is not done and whose dependencies are done. Work on the branch `docs/status.md` names, or else on one named after the task, such as `task-2-4-images`.
2. Read the task file and every file under its "Read first" heading. You do not need the other tasks.
3. Before writing code, list the files you will add or change. If the task and the code disagree, stop and say so.
4. Do that task only. Write the tests with the code, not after it.
5. Pass every item under "Checks". Items marked **(person)** need a human: prepare them, say what to do, and leave them open.
6. If a check cannot pass, stop and report what you tried. Do not weaken, skip or delete a check or a test.
7. If you must change something another task relies on, update the context file in the same commit. A new or moved file goes in `docs/map.md`; a test checks it.
8. Commit in small steps. Mark the task done in `docs/plan.md` in the last commit. Do not push to `main`, `qa` or a live service unless the person asked for it.

## When instructions disagree

The higher one wins: the person's latest message, the answers in `docs/questions.md`, this file, the task file, the context files, the draft code. Report the conflict either way.

## How to report

> **Task:** 2.4 Images
> **Result:** done, or stopped at step 3
> **Checks:** each one as passed, failed or waiting for a person, with how you tested it
> **Changed outside the task:** files and why, or "nothing"
> **Decisions I made:** anything the files did not settle

## Rules that apply to every task

- TypeScript strict mode, Next.js App Router. No `any` in code you write.
- Pin exact dependency versions and commit the lockfile. Add a dependency only if `context/architecture.md` lists it. If you need another, ask first.
- Read the installed package's own documentation before using Puck, Next.js or better-auth. Their interfaces change between versions.
- Modules and blocks are plain React components. Their settings are described in a separate `settings.ts`, which is data and holds no editor code.
- Store pages never import from `builder/editor/`, not even through another file. One such import sends the whole editor to every shopper.
- A module draws the same way in the store (on the server) and in the preview (in the browser). It must not fetch data, be `async`, or read files. Everything it needs arrives as props.
- The builder lives in `builder/`. The store's own code lives in `modules/`, `blocks/` and `content/`. `builder/` learns about modules only through `registry.ts`.
- The editor writes only to `content/` and `public/images/`. It never writes code.
- Every editor route and every route that changes something checks the signed-in user on the server, on every request. Hiding a button is not a check. The one public route that stores anything is `POST /api/reviews` (task 5.8), and it can only add to the waiting list.
- Until task 3.1 is done, `/editor`, `/editor/preview` and every route under `/api/editor/` must return 404 in production builds.
- Never hard-code text a visitor or an owner reads. Store text is content. Editor text goes in `builder/editor/messages/en.json` from task 1.3 on.
- The cart stores product, variant and quantity only. Prices always come from the catalogue.
- Money is a whole number of cents. Never do money arithmetic with decimals.
- Copy the features of Shopify's Dawn theme, never its code, images or text. Its licence allows use only with Shopify.
- Outside services: GitHub, Vercel and Google sign-in only. No Puck Cloud, no Puck AI, no analytics. The one exception is YouTube: a page with a video shows its thumbnail from `i.ytimg.com` when the owner gave no cover photo, and loads the player only after a visitor presses play.
- Never commit secrets. List every environment variable, without its value, in `.env.example`.
- Accessibility: WCAG 2.2 AA for contrast, focus and keyboard use, in the store and in the editor's own controls.

## Words we use

| Word | Meaning |
| --- | --- |
| Module | A full-width band of the page, such as a hero. Shopify calls it a section |
| Block | A piece of content inside a module, such as a heading |
| Item | A module or a block, when a rule covers both |
| Slot | The place in a module that holds blocks |
| Waiting review | A shopper's review that nobody has approved yet. Kept in private storage, never in Git |
| Owner | The person who runs the store and does not write code |
| Developer | The person who writes modules and sets up the project |
| Draft | Edits that are in the browser and not saved |
| Save | Write the draft to the QA site, as a Git commit on `qa`. On a developer's computer, write it to files |
| Saved content | What is on `qa`. It may be ahead of the live site |
| Publish | Copy the saved content to the live site, as a Git commit on `main`. Content only, never code |
| Release | A developer moves new code from `qa` to `main`. Never publishes an owner's saved content |

## Commands

| Command | Does |
| --- | --- |
| `npm run dev` | Store at `/`, editor at `/editor` |
| `npm run lint` | ESLint, including the import rules in `context/architecture.md` |
| `npm run typecheck` | Types |
| `npm run test:unit` | Vitest |
| `npm test` | Playwright, in Chromium |
| `npm run test:browsers` | The editor tests in Firefox and WebKit too |
| `npm run build` | Production build |
| `npm run content:check` | Validates every file in `content/` (from task 2.1) |

A task is done when its own checks pass, and `lint`, `typecheck`, `test:unit`, `npm test` and `build` all pass on a clean checkout.
