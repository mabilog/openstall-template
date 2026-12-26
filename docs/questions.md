# Points that need clarification

Answer with the number and a letter, for example "1a, 5b". All twelve questions have an answer in the table at the end. Those answers win over the options below. Write each answer in that table.

## Changes how the product works

### 1. What does Save send?

An owner may edit Home, then About, then a product, before pressing Save.

- **a. Everything that changed (default).** The Save button lists the changed pages first. One save, one rebuild.
- b. Only the page on screen. Other pages stay as drafts. Clearer per page, but shared parts such as the header and theme then need their own Save.

Affects tasks 2.2, 3.3.

### 2. Is there one header and footer for the whole store?

- **a. Yes (default).** They appear on every page in the editor, marked "On every page". Editing them anywhere changes them everywhere.
- b. A page can switch them off, for example for a landing page.
- c. A page can have its own version.

Affects tasks 2.1, 2.3, 6.1.

### 3. What does a shopper do at the end of the cart?

There is no payment until the next MVP, so the live cart is a dead end.

- **a. Show an editable note (default):** "Online checkout is coming soon. Email us to order", with the store's email address.
- b. Show the totals and nothing else.
- c. Add an "Order by email" button that opens an email already filled with the cart.

Affects task 5.5.

### 4. Who can use QA?

Vercel's free plan lets one person outside your account open a protected site.

- **a. Developers only (default).** Owners work on the live site and can restore earlier versions.
- b. You and one owner. That owner also needs a Vercel account.
- c. Remove Vercel's protection and rely on hiding QA from search engines. Anyone with the address can see the test store, but editing still needs sign-in.

Affects task 3.5.

### 5. Where do videos come from?

The rule so far is to use only GitHub, Vercel and Google. Videos are too large to keep comfortably in Git.

- **a. A YouTube or Vimeo link (default).** The page shows our own cover image and contacts YouTube or Vimeo only after the visitor presses play.
- b. Uploaded files, up to 4 MB. This suits only a few seconds of silent video.
- c. No video in this MVP.

Affects task 6.3.

### 6. What can an owner not do?

- **a. Owners can do everything except lock items and delete required pages (default).** Custom CSS is included.
- b. As above, and custom CSS is for developers only.
- c. Owners can edit and reorder, but cannot add or delete modules or pages.

Affects tasks 2.3, 3.1, 3.6, 4.3.

## Details of the sample store

### 7. What does the cookie shop look like?

Send any of these you care about. The default is a clearly invented placeholder.

| Detail | Default |
| --- | --- |
| Name | Cookie Shop |
| Colours | Cream, dark chocolate, one warm accent |
| Heading and body fonts | Fraunces and Inter |
| Cookies | Chocolate chip, Oat and raisin, Ginger snap |
| Box of 6 | 18.00 CAD, 14.00 USD |
| Box of 12 | 32.00 CAD, 25.00 USD |
| Photos | Our own drawn illustrations |

Affects tasks 4.1, 7.2.

## Setup choices still open

### 8. How do people sign in?

- **a. Google, with a list of allowed emails (default).** No passwords to store, which suits a project with no database.
- b. Email and password. This needs somewhere to store password hashes, and an email service for password resets.

Affects task 3.1.

### 9. Which email addresses are allowed, and who tests as the owner?

Default: only the project’s owner, as developer, until a test owner is chosen. Put addresses in environment variables, never in the repository.

Affects tasks 3.1, 7.3.

### 10. Are drafts tied to one browser?

- **a. Yes (default).** A draft started on one computer is not on another until it is saved.
- b. Drafts follow the person. This needs a "save as draft" commit to a separate branch, which adds about one more task to step 3.

Affects tasks 2.2, 3.3.

### 11. Does Save change the live site?

- **a. No (default).** Save updates the QA site. A separate Publish button sends the saved changes to the live site.
- b. Yes. One button, straight to the live site.

Affects tasks 3.2, 3.3, 3.5, 3.7.

### 12. How does a shopper's review reach the site?

- **a. The store approves it first (default).** It waits in private storage on Vercel. After approval it becomes content, and appears with the next Publish.
- b. It appears at once, and the store can remove it later. Quicker, but spam and bad photos are public until someone looks. Pages would also have to load reviews from storage on every visit.

Affects tasks 5.7, 5.8.

## Small choices already made

Agents follow these. Say so if you disagree with one.

| Topic | Choice |
| --- | --- |
| Project name | Openstall (the project’s owner, 23 Dec 2026) |
| Sizes in the Style tab | Pixels, with a slider, a number box and a "Follow the theme" checkbox. Called padding and margin. Developers set the limits in code (the project’s owner, 24 Dec 2026) |
| Texts in the editor | A box for each language, together. Nobody has to switch languages to type (the project’s owner, 24 Dec 2026) |
| Country on a first visit | The owner's default. No pop-up; a switcher is in the header |
| Changing a page address | The old address redirects to the new one, as a temporary redirect so the address can be reused |
| Sorting products | Shoppers choose Relevant, Newest, Price low to high or Price high to low (the project’s owner, 22 Dec 2026) |
| What "Relevant" means | In a collection, the owner's own order. In search, the best match first |
| Who can publish | Owners and developers |
| What Publish sends | Everything saved since the last publish. The person sees the list first |
| Reviews | In this MVP (the project’s owner, 23 Dec 2026): stars, text and photos. No account or email address needed |
| Photos on a review | Up to 3, each at most 1 MB as sent. A proof-of-concept limit (the project’s owner, 23 Dec 2026) |
| Search | In this MVP (the project’s owner, 22 Dec 2026). It finds products first, then collections and pages, and runs in the shopper's browser with no outside service |
| Who saved a change | The Google account name goes in the commit, never the email address |
| French addresses | Same words as English: `/fr/products/ginger-snap` |
| Home page | Cannot be deleted; its address is fixed |
| Menus | One level of dropdown |
| Uploaded photos | JPEG, PNG or WebP; shrunk in the browser to 2400 px on the long side |
| SVG uploads | Refused, because an SVG can carry scripts. Developers can add them in code |
| SVG drawings in an import | Turned into normal photos (the project’s owner, 25 Dec 2026). A drawing the project has already stays a drawing |
| Where the sample store lives | In `sample-store/`, and in a separate template repository made from it with a new history. This repository, its store and its history stay private (the project’s owner, 25 Dec 2026) |
| Column in Multicolumn | Holds its own blocks, instead of the fixed "column card" in the earlier document |
| Editor on a phone | Shows a message asking for a larger screen |
| Browsers | Current Chrome, Edge, Firefox and Safari |

## Answers

| # | Answer | Date |
| --- | --- | --- |
| 1 | a. Save sends everything that changed | 22 Dec 2026 |
| 2 | a. One header and footer for the whole store | 22 Dec 2026 |
| 3 | All three: totals, the "coming soon" note, and an "Order by email" button | 22 Dec 2026 |
| 4 | a. Developers only. Owners check saved work in the editor's preview; one owner can be given access to QA in Vercel | 22 Dec 2026 |
| 5 | a, with YouTube only: the owner uploads to YouTube and pastes the link; the page shows the embedded player. A cover photo is optional; without one the thumbnail comes straight from YouTube (25 Dec 2026) | 22 Dec 2026 |
| 6 | a. Everything except locking items and deleting required pages | 22 Dec 2026 |
| 7 | The default look, cookies and prices | 22 Dec 2026 |
| 8 | a. Google, with a list of allowed emails | 22 Dec 2026 |
| 9 | The project’s owner as developer, and a new Gmail account made for testing as owner. The address goes in `EDITOR_OWNERS`, never in the repository | 22 Dec 2026 |
| 10 | a. Drafts stay in one browser until saved | 22 Dec 2026 |
| 11 | a. Save goes to QA, then Publish goes to the live site | 22 Dec 2026 |
| 12 | a. The store approves each review before it is published | 23 Dec 2026 |
