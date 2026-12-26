# Styling and shared settings

## Device sizes

| Device | Screen width | Preview width |
| --- | --- | --- |
| Mobile | up to 767.98 px | 360 px |
| Tablet | 768 to 1023.98 px | 768 px |
| Desktop | 1024 px and up | 1280 px |

Use CSS media queries only. Never detect the device in code.

## Attributes on every item

`render-config.tsx` builds these. The component spreads them on its outermost element with `{...root}`.

| Attribute | Purpose |
| --- | --- |
| `data-item="<id>"` | Target for this item's custom CSS |
| `data-module="hero"` or `data-block="heading"` | Fixed name owners can use in store-wide CSS |
| `data-hide-desktop`, `-tablet`, `-mobile` | Hides the item on that device |
| `data-text-size` with `--size-desktop`, `--size-tablet`, `--size-mobile` | Text size per device |
| `data-scheme` | Colour scheme |
| `data-style` with `--item-background`, `--item-padding-top` and so on | The shared style settings that are set, as a list of words. The rules are in the `settings` layer of `store.css` |

Mark inner parts with `data-part="image"` and list them in `settings.ts` as `parts`, so the editor can show owners what they can target. CSS Modules class names change between builds and are never documented.

## Order of styles

```css
@layer reset, theme, modules, settings;
```

1. `reset`: browser defaults
2. `theme`: variables from `theme.json`
3. `modules`: each module's and block's own CSS Module, wrapped in `@layer modules`
4. `settings`: what the owner picked in the Style tab, and the hide rules
5. No layer: the owner's custom CSS. It beats every layer without `!important`

The hide rules use `!important`, because hiding must always win.

## Shared style settings

Every item gets them without code of its own (`sharedStylesOf` in `builder/store/item-definition.ts`, drawn by `builder/editor/fields/style-field.tsx`).

- They act on the outermost element. A module must therefore put its own padding, corners and border there, or a setting adds to them instead of replacing them.
- A module describes `scheme` or `align` in its own `style` only to choose the options or to draw them its own way.
- Leave out what makes no sense with `sharedStyles: { width: false }`.
- Sizes are pixels, or missing to follow the theme or the module. A developer sets the smallest, largest and step of each slider in `PADDING`, `MARGIN` and `RADIUS` at the top of `builder/editor/fields/style-field.tsx`. The schema allows more (up to 1000), so a tighter slider never makes saved content invalid.
- Space above and below is 60% on mobile, set once as `--vertical-scale`.
- A module's width is that of its content, `--page-width`: narrow is 720 px, normal is the theme's, full is the whole screen. A narrow block is at most 480 px.
- A setting that is not set is not in the file.

## Custom CSS

- An item's `css` is nested in `[data-item="<id>"]`, in a `<style>` beside the item. The whole store's is `content/custom.css`, last on the page.
- `cssProblem()` in `builder/content/css.ts` checks both, in the editor and again in `parseFile()` on the server. It reads the block structure itself, because css-tree does not follow nested rules without `&`. What it does not understand, it refuses.
- Stricter than the task in two places: `@import` is refused everywhere, and so are `image-set()` and similar, which can load an address through a variable. On an item only `@media`, `@supports` and `@container` are allowed.
- CSS with an error stays out of the draft (`unfinished` in `builder/editor/state/store.ts`), so the page keeps the last version that worked and Save is refused. It is lost when the page is reloaded.
- A photo named in CSS counts as used, and must exist.

## Theme variables

| Group | Variables |
| --- | --- |
| Colour, set by each scheme | `--color-background`, `--color-text`, `--color-muted`, `--color-accent`, `--color-on-accent`, `--color-border` |
| Type | `--font-heading`, `--font-body`, `--font-heading-weight`, `--text-scale` |
| Shape | `--radius`, `--radius-button`, `--border-width` |
| Space | `--space-1` to `--space-8`, `--module-padding`, `--page-width`, `--gutter` |

Modules and blocks use only these for colour, font, corner and spacing. A raw colour in a module's stylesheet is a bug. `modules/` and `blocks/` must not name a font either; a test in `builder/store/theme.test.ts` checks both.

The theme's values are written by `builder/store/theme-css.ts` into a `<style>` element at the top of every store page and of the editor's preview, so a change in the Theme screen shows at once. Only the values the schema allows reach that CSS.

## Fonts

- Ten families are offered (`builder/store/fonts.ts`). Each file is in `public/fonts/<id>/<id>.woff2`, subset to Latin with accented letters, and its licence is `OFL.txt` beside it.
- A page loads only the one or two families its theme uses. It preloads them and contacts no font service.
- Text size `--text-scale` (90% to 120%) multiplies body text and every `data-text-size` item.

## Text size

- Desktop is always a number. Tablet and mobile are a number or `"auto"`.
- Auto is 85% of desktop on tablet and 70% on mobile, rounded, and never below 20 px.
- Text at 20 px or smaller on desktop keeps its size everywhere.
- Changing a size while previewing a device changes only that device.

## Tabs on every item

| Tab | Holds |
| --- | --- |
| Content | The item's text, photos, links and slots |
| Style | Its own style settings, then the shared ones from task 4.2, then custom CSS |
| Visibility | Three switches: Show on desktop, tablet, mobile. All start on |

Tabs are added by `builder/editor/config.tsx`, so a developer's custom module gets them without extra work. An item with all three switches off is left out of the store's HTML and stays in the editor's list.
