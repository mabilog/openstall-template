# 4.1 Theme screen

**Goal:** the owner changes colours, fonts and spacing for the whole store in one place.

**Depends on:** 2.3, 2.4
**Read first:** `context/styling.md`, `context/content-format.md`, `questions.md` (7)

## Settings

| Group | Settings |
| --- | --- |
| Logo | Image, width on desktop and mobile, browser tab icon |
| Colours | Three schemes (plain, tint, dark): background, text, muted text, accent, text on accent, border |
| Fonts | Heading and body, from 10; heading weight; overall text scale from 90% to 120% |
| Shape | Corner radius, button radius, border width |
| Spacing | Page width, space between modules (compact, normal, roomy) |

## Fonts

Inter, Source Sans 3, Work Sans, DM Sans, Nunito Sans, Karla, Lora, Merriweather, Playfair Display, Fraunces. Check each licence allows including the font files in an open source project and keep the licence texts. Store the files in the project; the site must not contact a font service.

## Steps

1. `builder/store/theme-css.ts`: turns `store.theme` into CSS variables. The page root in `render-config.tsx` draws them in a `<style>` element, so the preview updates by itself.
2. Theme screen: settings on the left, the current page on the right, live.
3. A contrast check for each text and background pair, with the measured ratio and a plain warning under 4.5 to 1.
4. "Back to the original theme" for one group or everything.

## Watch for

- Load only the two chosen fonts, with French accented letters included, and preload them.
- Check values before putting them in CSS. A colour must be a colour.
- The preview is an iframe. Changes must reach it without a reload.
- Heading sizes come from each block's text size. The overall scale multiplies them.

## Checks

- [x] One colour change updates every module that uses the scheme, in the preview and the store
- [x] No raw colours or font names remain in `modules/` and `blocks/`; a test searches for them
- [x] The network log of a store page shows only its own address, and two font families at most
- [x] A theme value such as `red; } body { display: none` is refused by the server
- [x] Low contrast shows a warning and does not block saving
