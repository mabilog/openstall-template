# 7.1 Export and import

**Goal:** move a whole store, or one page, from one project to another.

**Depends on:** 3.4, 3.6, 3.7, 6.4
**Read first:** `context/content-format.md`, `context/architecture.md`

## The file

A `.zip` with `manifest.json`, `content/` and `public/images/`.

```ts
type Manifest = {
  format: "openstall";
  formatVersion: 1;
  builderVersion: string;
  createdAt: string;
  kind: "store" | "page";
  itemTypes: string[];  // modules and blocks used
};
```

It never holds code, secrets or the allowed emails. A page export holds the page and its photos. It does not include products, reviews, theme or menus. A store export includes approved reviews and never waiting ones.

## Export

Build the zip in the browser with `fflate`, from the content the editor already has and the photos' addresses. This avoids the size limits of Vercel functions, so no server route is needed. It exports the last saved store, published or not, or the page on screen. Say when there are unsaved changes, because they are not included.

## Import

1. Open and check the zip in the browser. Nothing is sent yet.
2. Run migrations. Refuse a newer format than this builder knows.
3. Show what will be added, replaced and removed, and name any module this project does not have.
4. For a page: new IDs, a free address, and links to missing pages or products marked as broken.
5. Put the result in the draft, with its photos, so the person sees it in the preview.
6. Save as usual: photos one at a time, then one commit on `qa`. The live site changes only after Publish, so a whole import can be checked first. Skip photos the project already has, since the hash in the name shows that. Undo it with "Restore the whole store" from task 3.4.

## Watch for

- 200 photos take about three minutes because of GitHub's limit on requests. Show progress, and let an interrupted save continue.
- Treat the zip as hostile. Refuse more than 1,000 files, more than 300 MB unpacked, any file that unpacks to more than 100 times its packed size, names that climb out of the folder, links, and files that are not on the allowed list.
- The server checks everything again on Save. Import has no special route around validation or locks.
- Items of a missing type keep their data and show a placeholder, so adding the module later repairs the page.
- Only developers may import a whole store. Owners may import a page.

## Checks

- [x] Export, import into a fresh project, export again: `content/` is the same, and screenshots match
- [x] A zip with `../../package.json`, one with a 5 GB file inside and one with a script are all refused
- [x] A store in an older format imports after migration
- [x] Locks survive export and import
- [x] Undoing the import brings back the store as it was
- [x] A store of 200 photos imports against a fake GitHub that enforces the limits, with one failure in the middle

## Settled while building

- A drawing (SVG) or PNG that the project lacks becomes a normal photo (the project’s owner, 25 December 2026). So a store with its own drawings has other photo names after an import into a project without them.
- A review that the project has already stays as it is there. Undoing a saved import does not bring back reviews it removed; the import screen says so first.
- An owner's page import leaves out locks, because only a developer can set them.
