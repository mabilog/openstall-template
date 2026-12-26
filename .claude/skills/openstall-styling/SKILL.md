---
name: openstall-styling
description: Write or change CSS in Openstall: a module's or block's styles.module.css, theme variables, the layer order, device media queries, text size per device, hide rules, colour schemes, or the editor's own CSS. Use whenever a change adds a colour, font, size, spacing or breakpoint.
---

# Openstall: styling

Read `docs/context/styling.md` first. This skill lists the rules to check your CSS against.

## Layers

The order is fixed:

```css
@layer reset, theme, modules, settings;
```

- `reset`: browser defaults.
- `theme`: variables from `content/theme.json`.
- `modules`: each module's and block's CSS Module, wrapped in `@layer modules`.
- `settings`: the owner's Style choices and the hide rules.
- No layer: the owner's custom CSS. It wins over every layer without `!important`.

The hide rules use `!important`, because hiding must always win. Nothing else does.

## Rules for module and block CSS

- Everything in a module's `styles.module.css` sits inside `@layer modules`.
- Use theme variables only for colour, font, corner, border and spacing: `--color-background`, `--color-text`, `--color-muted`, `--color-accent`, `--color-on-accent`, `--color-border`, `--font-heading`, `--font-body`, `--radius`, `--radius-button`, `--border-width`, `--space-1` to `--space-8`, `--module-padding`, `--page-width`, `--gutter`.
- A raw colour, font or pixel value for those jobs is a bug. Check with a search of the new file for `#`, `rgb(` and `px` before you finish.
- Do not load fonts, images or styles from another host.
- Class names from CSS Modules change between builds. Never document them, and never rely on them in owner CSS. Owners target `data-item`, `data-module`, `data-block` and the `data-part` attributes instead.
- Mark inner parts with `data-part` and list them in `settings.ts` under `parts`, so the editor can show them to owners.

## Device sizes

| Device | Width | Preview |
| --- | --- | --- |
| Mobile | up to 767.98 px | 360 px |
| Tablet | 768 to 1023.98 px | 768 px |
| Desktop | 1024 px and up | 1280 px |

- Use media queries only. Never detect the device in code.
- Check every change at 360, 768 and 1280 px. No sideways scrolling at any of them.

## Text size

- Desktop is always a number. Tablet and mobile are a number or `"auto"`.
- Auto is 85% of desktop on tablet and 70% on mobile, rounded, and never below 20 px.
- Text at 20 px or smaller on desktop keeps its size on every device.
- A change while previewing one device changes only that device.

## Colour schemes

- Every module works in `plain`, `tint` and `dark`. Colour comes from the scheme variables, so test all three.
- Text must meet WCAG 2.2 AA contrast in every scheme. Check focus rings too.

## Attributes that styles rely on

`render-config.tsx` sets them on every item: `data-item`, `data-module` or `data-block`, `data-hide-desktop`, `-tablet`, `-mobile`, `data-text-size` with the `--size-*` variables, and `data-scheme`. Use them; do not invent new ones without adding them to `styling.md`.

## Editor CSS

- The editor page loads the store's CSS, and the editor's own CSS uses CSS Modules only, so neither changes the other.
- The preview is an iframe on the same origin, so media queries follow its width, not the window's.

Then run the gate in `openstall-verify`, and check the change in the browser at the three widths.
