# Openstall

An open source storefront builder: developers write the building blocks in code, and shop owners arrange, style and translate them in a visual editor, with Git in place of a database.

![The editor: the structure of the page and the settings of a heading on the left, a live preview of a cookie shop on the right](docs/images/editor-en.webp)

- **Owners** drag modules, edit text, photos, products and prices, and publish. They never see code, Git or a text file.
- **Developers** own one normal Next.js project and write modules as plain React components.
- **Shoppers** get fast static pages in English or French, with prices in Canadian or US dollars.

## What stands out

- **No database for the store's content.** It is checked JSON in Git, so every version is kept and can be brought back, and the store still works if the editor is removed.
- **Code and content travel separately.** An owner cannot publish unfinished code, and a developer's release cannot publish an owner's unfinished edits.
- **Nobody's work is silently overwritten.** Each save says which version it started from. If somebody else changed the content since, the editor warns instead of saving.
- **Shoppers never download the editor.** Import rules prevent it, and a check after every build searches the store's scripts for it.

| The store | On a phone | In French |
| --- | --- | --- |
| ![Home page of the sample cookie shop](docs/images/store-desktop.webp) | ![A product page on a phone](docs/images/store-phone.webp) | ![The home page in French on a phone](docs/images/store-phone-fr.webp) |

## Start in five minutes

You need [Node.js](https://nodejs.org) 20.9 or newer, and Git.

1. On GitHub, press **Use this template**, then **Create a new repository**. Clone the new repository and open its folder in a terminal.
2. Run `npm install`.
3. Run `npm run dev`.
4. Open http://localhost:3000 for the store and http://localhost:3000/editor for the editor.

On your own computer the editor needs no accounts, and Save writes to `content/`.

## Features

**For shop owners**

- Drag and drop, in the preview and in a list, with buttons that do the same from the keyboard
- 22 modules and 30 blocks: hero, slideshow, gallery, video, FAQ, testimonials, product grids, header, footer and more
- Previews for desktop, tablet and mobile. Anything can be hidden on one of them, and text has a size for each
- Colours with contrast warnings, ten fonts, spacing, and custom CSS for those who want it
- English and French side by side, with a list of what is not translated yet
- Products, collections, menus, shipping rates and pages
- Undo, drafts that survive closing the browser, version history, and going back to an earlier live version
- Export and import of a page or a whole store

**For shoppers**

- Product options, a cart with shipping and totals, and ordering by email
- Search that forgives accents, with no outside service
- Reviews with photos, shown only after the store approves them
- No accounts and no tracking

**For developers**

- A module is a component and a settings file. The editor builds its form from the settings
- Locks that decide what an owner may not move or change
- A style guide at `/editor/style-guide` with every colour, font, text style, icon and module in the store's theme
- Scripts that prepare and check a release

![The style guide, with the colours of the theme and their contrast](docs/images/style-guide.webp)

## How it works

```mermaid
flowchart LR
  draft["Draft<br/>in the browser"] -- "Save" --> qa["Test site<br/>qa branch"]
  qa -- "Publish: content only" --> live["Live site<br/>main branch"]
  code["Code"] -- "merge" --> qa
  qa -- "Release: code only" --> live
```

A few decisions behind it:

| Problem | What was done | Where |
| --- | --- | --- |
| Two people save at once | The server compares the version each save started from, and Git's own update without force catches the last moment | `builder/storage/github.ts` |
| Pages are static, but there are two currencies | Both prices are in the page. A small script picks the country before anything is drawn, so nothing jumps | `builder/store/country.ts` |
| Strangers can send reviews with photos | Limits, a trap for bots, photos written again from their pixels, and a waiting list that has no way to reach the content | `builder/reviews/receive.ts` |
| Owners can type CSS | It is parsed. What is not understood is refused, and an item's CSS cannot reach outside the item | `builder/content/css.ts` |

Built with Next.js 16, React 19, strict TypeScript, [Puck](https://puckeditor.com) for the editor's canvas, Zod, better-auth, Octokit and CSS Modules. `docs/map.md` shows what is where, with drawings.

## Quality

- 314 unit tests, and 172 browser tests that use a real mouse for the drags
- Accessibility rules (WCAG 2.2 AA) checked automatically in the store and the editor
- Lighthouse, mobile setting, December 2026: 100 for performance, accessibility, best practices and SEO, on the sample home page and on a page of 20 modules. Measured on a production build served from the same computer, so a real site will be somewhat slower

## How it was built

With AI, openly. Claude, an AI coding agent, wrote the code, the tests and most of the documents. A person decided what to build and what to leave out, answered the design questions, set up the services, tried each step on the online sites and approved the releases.

What kept the agent on track is in this repository: a plan of 38 small tasks with checks (`docs/plan.md`), rules (`AGENTS.md`), a project map that a test keeps true (`docs/map.md`), and a full test run before a task counts as done.

## What it does not do yet

- **Take payments online.** Orders go by email. Stripe is the next planned version
- Tax, stock counts, discounts, customer accounts, contact forms and blogs
- Languages other than English and French. The editor's French was written by an AI model, and no French speaker has read it yet
- It has not been tried with a screen reader by a person. The automatic rules pass

It is a proof of concept for small shops of up to a few hundred products.

## Make it your store

- The template comes with a sample cookie store. Change it in the editor, or run `npm run store:empty` to begin with the smallest valid store. That removes the products, photos and pages, so it works only when all of them are in Git.
- **Everything about the cookies is made up**, ingredients and allergens included. In the editor, Shop, Before launch lists the texts you must replace.
- Write the source and licence of each new image in `public/images/CREDITS.md`.
- `/en/library` shows every module on one page, for developers. No menu, search or site map leads there.

## Guides

| You want to | Read |
| --- | --- |
| Run a store in the editor | [Owner's guide](docs/owner-guide.md), [guide du propriétaire](docs/owner-guide.fr.md) |
| Write a module | [Add a module](docs/add-a-module.md) |
| Put the store online | [Going live](docs/going-live.md) |
| Move code to the live site | [Releasing](docs/releasing.md) |
| Move a store to a newer Openstall | [Updating](docs/updating.md) |
| Find your way in the code | [Project map](docs/map.md), [status](docs/status.md), [plan](docs/plan.md) |

## Licence

[MIT](LICENSE). The fonts in `public/fonts/` are under the SIL Open Font License, and the icons in `blocks/icon/` under the ISC and MIT licences. Their licences are beside them.
