# 2.5 Copy, paste and reuse

**Goal:** copy a module or block, with its text, translations and styling, to any page.

**Depends on:** 2.3, 2.4
**Read first:** `context/content-format.md`

## Steps

1. Copy, Paste after, Duplicate and Delete in the selected item's menu, with the usual keyboard shortcuts when focus is not in a text field.
2. Keep the copied item in browser storage, so it survives switching pages and works in another tab of the same site.
3. Paste gives new IDs to the item and everything in it, with `walkItems()`.
4. A module pastes after the selected module, or at the end. A block pastes after the selected block if the slot accepts it.
5. When a paste is not allowed, say why: "A heading cannot go in the header".
6. The Add tab lists every module in the registry with a name, a small picture and a search box.

## Watch for

- Translations, shared styles and custom CSS get their screens in step 4, but the content format already has them. Test with a hand-written item that has all three.
- Custom CSS uses the item's ID through its scope, never written inside the text. A copy must therefore keep its look with no rewriting.
- Do not copy locks.
- Read the copied data as untrusted input. Validate it before pasting.
- Header, footer, product details and other template-only modules cannot be pasted on ordinary pages.

## Checks

- [ ] A module pasted on another page keeps its text in both languages, its style, its CSS and its device switches
- [ ] Editing the copy leaves the original alone, and the reverse
- [ ] No two items in the store share an ID after ten pastes
- [ ] Paste is one step in undo

## Not in this task

Linked copies that change together. Saved presets.
