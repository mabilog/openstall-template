# 2.3 Pages

**Goal:** create, rename, duplicate and delete pages, and move between them in the editor.

**Depends on:** 2.2
**Read first:** `context/content-format.md`, `questions.md` (2, 6)

## Steps

1. Store route that finds a page by its address and shows header parts, modules and footer parts. Pages are built in advance; an unknown address gives 404.
2. Page switcher in the top bar, and a Pages screen: name, address, last change in this draft.
3. New page: name, suggested address, start empty or copy an existing page.
4. Page settings, shown when nothing is selected: name, address, search title, description, social image.
5. Delete with a confirmation. List the menus and links that point at the page.
6. When an address changes, add a redirect from the old one to `site.json`. The store page route reads that list and builds one page per old address, so a redirect works without restarting the server. Use temporary redirects (307), because browsers remember permanent ones and the owner may reuse the address.
7. Shared areas (announcement bar, header, footer) appear on every page with the label "On every page". Saving them writes `layout.json`.

## Address rules

- Lower-case letters, digits and single hyphens. Suggest one from the name and turn accents into plain letters.
- Reserved: `products`, `collections`, `search`, `cart`, `editor`, `api`, `images`, `en`, `fr`.
- Home has an empty address and cannot be deleted. The four legal pages can be edited, not deleted. The server checks this, for developers too.
- If a new page takes an address that has a redirect, remove the redirect. Never create a loop or a chain.

## Watch for

- Give `<Puck>` a `key` with the page ID. Its `data` is read once, so without a new key the old page stays on screen.
- Duplicating a page gives every item a new ID.
- Switching pages must not lose the draft or undo across pages by surprise. Undo works within the page on screen; say so when the history is empty.
- A deleted page that is still in someone's draft is a conflict, not a crash.

## Checks

- [ ] On a local computer, a new page appears at its address after Save
- [ ] The old address of a renamed page leads to the new one
- [ ] Two pages cannot share an address, and reserved words are refused
- [ ] Editing the footer on one page changes it on all pages
- [ ] Links to a renamed page still work, because they use its ID
