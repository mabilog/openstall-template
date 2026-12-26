# Move a store to a newer Openstall

For a developer. A store made from the template does not update itself. Make a new project from the newest template and move the store into it. The old site stays up until you switch, so there is no hurry.

## What moves

| Moves with the export | Move it yourself | Does not move |
| --- | --- | --- |
| Pages, header, footer, theme, custom CSS, store text | Your own modules and blocks | Reviews that still wait |
| Products, collections, menus, store settings | Drawings (SVG) in `public/images/` | Version history: it stays in the old repository |
| Approved reviews, and every photo in use | The settings in Vercel | Drafts nobody saved |

## 1. Export the old store

1. Ask everybody to press **Save**, and to stop editing until you are done.
2. In the old editor, go through the waiting reviews: Shop, Reviews. Approve or reject each one, then save.
3. Shop, **Export and import**, **Export the whole store**. You get one `.zip` file with everything that is saved, published or not.

Keep this file. It is also a good backup.

## 2. Make the new project

1. On GitHub, open the template and press **Use this template**. Clone the new repository.
2. Copy your own folders from `modules/` and `blocks/`, and add their lines to `registry.ts`. Do not copy the whole `registry.ts`: the new one may list more modules.
3. If the store uses drawings (SVG), copy them to `public/images/`. An import turns a drawing that the project lacks into a normal photo.
4. If you changed other code in the old project, make those changes again.
5. Run `npm install`, `npm run typecheck` and `npm run test:unit`. A module written for the old version may need a small change.

## 3. Import the store

1. Run `npm run dev` and open http://localhost:3000/editor.
2. Shop, **Export and import**. Choose the file under **Import**.
3. Read what it says:
   - "This project has no code for" names a module you did not copy. Its content is kept. Go back to step 2, or accept that shoppers do not see it.
   - Drawings that become photos.
   - Links that lead to something missing.
4. Press **Put it in my draft**. Look at the pages, in both languages and on mobile.
5. Press **Save**. On your computer this writes files and publishes nothing.
6. Run `npm run content:check` and `npm run build`. Then commit.

An older format is brought up to date by the import. If the file is from a **newer** Openstall than the project, the import refuses it.

The sample store's photos stay in `public/images/`, not used. Remove them under Photos in this store.

## 4. Put it online

1. Follow [going-live.md](going-live.md) for the new repository, with its own token and its own review storage. You can use the same Google sign-in client: add the new addresses to it.
2. Compare the new live site with the old one, page by page.
3. Move your own domain from the old project to the new one in Vercel. Set `BETTER_AUTH_URL` to it, check that the domain's address for Google is listed, and redeploy.
4. Ask the owners to sign in and to change one word, save and publish.

## If you need to go back

Move the domain back to the old project. Nothing there has changed. What was edited in the new store since then stays in the new store; export single pages from it if you need them.
