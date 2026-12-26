# 2.4 Images

**Goal:** add photos in the editor, with descriptions, without large uploads.

**Depends on:** 2.2
**Read first:** `context/architecture.md` (limits), `context/content-format.md`

## Steps

1. Image field: choose a file or drop it, preview, replace, remove, and a description for each language or a "Decorative" tick.
2. In the browser: accept JPEG, PNG and WebP up to 20 MB. Correct the rotation, shrink to 2400 px on the long side, save as WebP, and aim under 1 MB.
3. Keep the new photo in the draft (IndexedDB). The preview and full screen show it from there.
4. On Save, send each new photo to `POST /api/editor/images`, one request each. The server replies with a reference, which goes into the save.
5. File name: a cleaned form of the original plus a short hash of the contents, so names never clash and caches never go stale.
6. Image library: the photos already in the project, with a search and a mark on unused ones. Unused photos can be deleted.
7. `StoreImage` in `builder/store/`, the only way modules show photos. In the store it uses Next.js `Image` with the right `sizes`, stored width and height, and lazy loading except for the first large image. In the editor it shows unsaved photos from `store.imageUrls`, with `unoptimized`, because the image service cannot read a `blob:` address.

## Server checks

Signed-in user (from task 3.1; until then the route returns 404 in production), 4 MB limit, real file type from the first bytes and not the name, at most 2400 px on the long side. Refuse SVG.

## Watch for

- Shrinking in the browser also removes location data that phones put in photos. Test that it does.
- Not every browser can write WebP from a canvas. Check the type that comes back, and use JPEG when it is not WebP.
- Release `blob:` addresses when they are no longer shown. They are lost on reload, so make new ones from IndexedDB.
- If the third of five photos fails, a retry must not send the first two again.
- Refuse to delete a photo that the saved content or the draft still uses, and list where. The live site keeps its own copy until the next publish.
- Local storage writes the photo at commit time, like GitHub, so an unsaved photo never appears in the folder.

## Checks

- [ ] A 12 MB phone photo uploads, is upright and has no location data
- [ ] A renamed `.exe`, an SVG and a 5 MB request are refused
- [ ] The preview shows a new photo before Save
- [ ] An image with neither a description nor the "Decorative" tick shows a warning
- [ ] The page does not jump while images load
