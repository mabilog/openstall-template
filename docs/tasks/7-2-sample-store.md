# 7.2 Sample cookie store and template

**Goal:** someone who starts a project from the template gets a complete, good-looking store.

**Depends on:** 6.5
**Read first:** `context/product.md`, `questions.md` (7)

## Pages

| Page      | Modules                                                                  |
| --------- | ------------------------------------------------------------------------ |
| Home      | Hero, Featured products, Image with text, Multicolumn, Testimonials, FAQ |
| About     | Hero, Rich text, Gallery                                                 |
| Shop      | Collection list, Featured products                                       |
| Legal     | The four from 6.5                                                        |
| Templates | Product, collection, search, cart, not found                             |

Every module and block in the library appears at least once in the store or on a hidden "Library" page that developers use for screenshots.

## Products

Three cookies with the details in question 7. Each has a summary, description, two box sizes, prices in both currencies, ingredients, allergens, storage, net weight and three images. Give them different `publishedAt` dates, so "Newest" can be seen working.

## Steps

1. Write the content in English and French.
2. Draw or prepare the images. Record the source and licence of each in `public/images/CREDITS.md`.
3. Make the repository a GitHub template. A new project must work with `npm install` and `npm run dev`, and no accounts.
4. `npm run store:empty`: removes the cookie content and leaves the smallest valid store.
5. Measure a long page: a copy of the home page with about 20 modules and a photo in most of them, in a production build, with Lighthouse's mobile setting. Run it from a folder outside the project, because Lighthouse is not a dependency. Use the middle of three runs. Do not keep the long page in the sample store.

## Watch for

- Ingredients and allergens are invented. Mark them as sample data that must be replaced.
- No real business names or addresses. The store starts with no reviews, because made-up ones could be published by mistake.
- If the long page is slow, find the cause before changing anything. Photos after the first and the video player already load late. Next in line are `content-visibility: auto` on modules that are off screen (test it with the fixed header and links within a page), then loading a heavy module's JavaScript late. Do not load whole modules late: search engines and visitors without JavaScript would miss them.
- French written by an agent needs a French speaker's check before launch.

## Checks

- [x] A fresh copy of the template runs in under five minutes by following the README
- [x] `content:check` gives no errors and no warnings
- [x] No text is missing in either language
- [x] Every image has a recorded source
- [x] `store:empty` leaves a store that builds
- [x] The home page and the long page each score at least 90 for performance on Lighthouse's mobile setting. Write both scores in `docs/status.md`
- [x] On the long page, only the first photo loads before scrolling, apart from those the browser fetches because they are close
- [x] **(person)** The French of the sample store is good, the project’s owner reports (26 December 2026)
- [ ] **(person)** A French speaker has read the French of the editor
- [x] **(person)** the project’s owner approves the drawings (26 December 2026)

## Built like this

- The Library page has `hidden: true`: its address works, but no search and no site map leads there. There is no switch for it in the editor.
- `/editor/style-guide` was added at the project’s owner's request: every colour, font, text size, text style, icon and module in the draft's theme. It is behind the sign-in, and the Theme screen links to it. Its examples come from the registry, so a new module shows up by itself.
- `store:empty` refuses to start until Git has everything it would remove.
