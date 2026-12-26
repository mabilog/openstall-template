# 4.3 Custom CSS

**Goal:** a text area for CSS on each item and for the whole store.

**Depends on:** 4.2
**Read first:** `context/styling.md`, `questions.md` (6)

## How it works

| | On an item | Whole store |
| --- | --- | --- |
| Where | Style tab, "Custom CSS" | Theme screen |
| Saved in | the item's `css` | `content/custom.css` |
| Applies to | that item and what is inside it | every page |
| Limit | 10 KB | 50 KB |

What an owner types on an item is nested inside its own selector:

```css
[data-item="hero-1"] {
  /* typed by the owner */
  background: linear-gradient(#fff, #fee);
  [data-part="image"] { border-radius: 24px; }
  @media (max-width: 767.98px) { padding: 0; }
}
```

It is rendered in a `<style>` element beside the item, outside any layer.

## Steps

1. Text area with line numbers, a fixed-width font and errors under it. The preview updates a moment after typing stops.
2. A list of names the owner can target in this item, from `parts` in `settings.ts`. Clicking one inserts it.
3. `builder/content/css.ts`: parse with `css-tree`, in the browser and again on the server.
4. Store-wide CSS as the last stylesheet on the page.

## Refuse

- Anything that does not parse, including an unclosed brace that would swallow later rules
- `<` followed by `/style`, in any letter case, comments included
- On an item: `@import`, `@font-face`, `@keyframes`, `@layer`, `@namespace` and a selector that starts from `html`, `body` or `:root`
- `url()` with anything except this site's own images or `data:image/`
- In store-wide CSS: `@import` from another site. The earlier plan allowed it; it would break the rule on outside services

## Watch for

- A nested selector can still reach out, for example `body:has(&)` or `& + *`. Judge the parsed selector, not the text. Allow a selector on an item only if, after an optional `&` at the very start, it uses descendant (space) and child (`>`) combinators, and has no `:has()`, no `&` anywhere else and no `:root`, `html` or `body`.
- The item ID goes into the selector. It is safe only because the content format limits its characters.
- `position: fixed` or a huge negative margin can still cover the page. That is accepted; the owner sees it in the preview.
- While the text has an error, keep showing the last version that worked. Save is refused until it is fixed or removed.
- Custom CSS must not affect the editor's own screens. The preview iframe separates them.

## Checks

- [x] Item CSS beats the module's own style and its Style settings, without `!important`
- [x] Item CSS cannot change a neighbour. Test the escapes above
- [x] Each refused example gives a message that says what and where
- [x] A pasted copy of the item keeps the look
- [x] The server refuses bad CSS sent directly
