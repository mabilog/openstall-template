# 1.4 Show per device and text size per device

**Goal:** three visibility switches on every item, and a text size for each device on every text block.

**Depends on:** 1.3
**Read first:** `context/styling.md`

## Steps

1. `VisibilityField`: "Show on desktop", "Show on tablet", "Show on mobile".
2. `TextSizeField`: one row per device with a slider, a number box and an Auto button for tablet and mobile. Highlight the row for the device being previewed.
3. Mark hidden items in the structure list, for example "Not on mobile" or "Hidden".
4. In the preview, a hidden item disappears at that width, as visitors would see. Selecting it in the list still shows its settings, with a note saying why it is not visible.

## Watch for

- Number box: accept 10 to 160. Ignore an empty box until the person leaves it, then restore the last value.
- IDs in old or hand-edited data may hold odd characters. Escape item IDs when generating CSS for the marks.
- The mark must be readable by screen readers, or repeated in the settings panel.

## Checks

- [ ] Turning off "Show on mobile" hides the item at 360 px only, in the preview and the store
- [ ] Changing the mobile size leaves tablet and desktop unchanged
- [ ] With all three switches off, the item is missing from the store's HTML and still in the editor's list
- [ ] A module written without any mention of visibility still gets the tab

## Not in this task

Any other setting per device. If one is wanted later, it follows the same shape.
