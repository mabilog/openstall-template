# Product context

## What we are building

The project is called **Openstall**: a market stall that is open source. Write it with one capital, and `openstall` in code, packages and folders.

A person opens `/editor` on their own website, signs in, and changes the site by dragging modules and filling in settings. A live preview sits on the right. Save puts the changes on a private QA site, and Publish puts them on the live site. The whole thing is a normal Next.js project they own.

It is a personal, open source (MIT) proof of concept. There is no client and no deadline.

## Who uses it

| Person | Does | Never needs to |
| --- | --- | --- |
| Developer | Starts a store from the template, writes modules, sets up hosting, locks what should not change | Edit content JSON by hand |
| Owner | Arranges modules, edits text, photos, products, colours and translations, saves, publishes | See code, Git or JSON |
| Shopper | Browses, picks options, fills a cart and writes reviews, in English or French, in CAD or USD | Have an account |

They take turns. Two people editing at once is out of scope, but a save must never silently overwrite someone else's.

## The sample store

A small cookie shop with three products, selling in Canada and the USA. Each cookie is one product with one option, box size (6 or 12). The product format allows two options. See question 7 for the look.

## Decisions that shape everything

| Topic | Decision |
| --- | --- |
| Projects | One project per store, from a GitHub template |
| Saving | Save commits to the `qa` branch and Vercel rebuilds the QA site |
| Publishing | Publish copies saved content to `main` and Vercel rebuilds the live site |
| Environments | Local for code, QA for saved content and testing, production for the live site |
| Nesting | Two levels only: modules hold blocks |
| Devices | Every item can be shown or hidden on desktop, tablet and mobile; text has a size for each |
| Languages | English and French, in the store and in the editor. The owner picks the store's default |
| Currencies | CAD for Canada, USD for the USA. Both typed by hand, never converted |
| Shipping | Flat 10.00 in either currency, free from 100.00. The owner can change both |
| Cart | A cart page with totals, a "checkout is coming soon" note and an "Order by email" button. No payment in this MVP |
| Video | A YouTube link, shown in YouTube's embedded player after a press on play. YouTube's thumbnail, or the owner's own cover photo, until then |
| Owner limits | Owners can do everything except lock items and delete required pages |
| Sorting | Shoppers sort products by Relevant, Newest, Price low to high or Price high to low |
| Search | Finds products, collections and pages, in the visitor's language |
| Reviews | Shoppers send stars, text and up to three photos. The store approves each one before it appears |
| Custom CSS | A text area on each item and one for the whole store |
| Reuse | Any module works on any page. A copy is independent of the original |
| Updates | Export the store, import it into a newer template |

## Not in this MVP

Stripe Checkout and cookie consent (next MVP). Tax, stock counts, discounts, accounts, orders. Teams and invitations. More languages. Contact and newsletter forms. Review replies, votes and proof of purchase. Collection filters, such as by size or price range. Blog. AI generation. Designing new modules without code.

If a task seems to need one of these, stop and ask.
