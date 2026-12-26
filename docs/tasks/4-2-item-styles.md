# 4.2 Style settings on every item

**Goal:** the same basic style settings on every module and block, without code in each one.

**Depends on:** 4.1
**Read first:** `context/styling.md`

> Changed on 2026-12-24 at the owner's request: sizes are pixels with a slider, not steps. `context/styling.md` has the current rule.

## Settings

```ts
type ItemStyle = {
  scheme?: "plain" | "tint" | "dark";      // modules
  background?: string;                     // a colour, replaces the scheme's
  paddingTop?: Step; paddingBottom?: Step; // modules
  marginTop?: Step;                        // blocks
  width?: "narrow" | "normal" | "full";
  align?: "left" | "center" | "right";
  radius?: Step;
  border?: boolean;
};
type Step = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8; // the theme's spacing steps
```

A missing value means "follow the theme or the module". Every control shows that state and has a way back to it.

## Steps

1. Add the group in `builder/editor/config.tsx`, in the Style tab, under the item's own settings.
2. Turn values into variables and attributes on the item's root. The rules live in the `settings` layer.
3. `scheme` and `align` already exist from task 2.1. Add the rest without changing them.
4. An item can leave out settings that make no sense for it, with `sharedStyles: { width: false }`.

## Watch for

- Steps, not pixels, so a theme change keeps the page consistent. Someone who needs an exact value uses custom CSS.
- Top and bottom space on mobile is 60% of desktop, set once in the theme and not per item.
- A custom background can make text unreadable. Use the same contrast check as the theme.

## Checks

- [x] A new module with no style code of its own gets all the settings, and they work
- [x] Resetting a setting removes it from the saved file
- [x] The preview and the store look the same at all three widths
- [x] Changing one item changes nothing else on the page
