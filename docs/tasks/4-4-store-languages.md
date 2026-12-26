# 4.4 English and French in the store

**Goal:** every text a shopper reads exists in both languages, at its own address.

**Depends on:** 2.3
**Read first:** `context/content-format.md`, `context/puck.md`, `context/writing-a-module.md`

## Addresses

- `/en/...` and `/fr/...`, always with the prefix. `/` redirects to the default language.
- An address without a prefix redirects to the same page in the default language.
- The words after the prefix are the same in both languages.
- Changing the default language changes where addresses without a prefix go and which text fills a missing translation. No address stops working.
- The redirects in `site.json` work under both prefixes.

## Steps

1. Move store pages to `app/(store)/[locale]/`, with the two root layouts from `context/architecture.md`. Set up next-intl for fixed store text from `content/text/`.
2. Extend `localizedText()` from task 2.1 and add `localizedRichText()`. Each shows the language chosen in the top bar, with a mark when a translation is missing and the default language's text as a hint.
3. In `render-config.tsx`, use the current language when turning localized settings into plain text, including settings inside lists.
4. A language menu in the editor's top bar. It switches the preview. Since 2026-12-24, at the owner's request, every text field shows a box for each language that is on, so the menu no longer changes the fields.
5. Store settings: default language, and whether French is on.
6. Redirects without a language prefix, in `proxy.ts`. Leave out `/editor`, `/api`, files and images.
7. `<html lang>`, `hreflang` links for both languages and `x-default`, and a translated title and description.
8. A language switcher block in the plain header from task 2.1, that stays on the same page.
9. A "Missing translations" list with a link to each place.

## Falling back

Show the default language's text when a translation is missing or only spaces, and set `lang` on the item's outermost element so screen readers pronounce it properly. `render-config.tsx` knows when it fell back, so components do nothing. If a page has no translated title at all, leave it out of the other language's `hreflang`.

## Watch for

- Only text, image descriptions and search details differ. Layout, photos, links and switches are shared.
- French needs a narrow no-break space before `?`, `!` and `;`. Store what was typed; do not change it automatically.
- Prices: use `Intl.NumberFormat` with the visitor's language and the currency. `18,00 $` in French Canada, `$18.00` in English.
- With French off, `/fr/...` redirects to English and the switcher disappears. The French text is kept.

## Checks

- [x] The starter page is complete in both languages, with a test that finds English left on French pages (`builder/editor/state/translations.test.ts`: the starter content has every text in French)
- [x] Removing one French text shows the English one there and a mark in the editor (`tests/languages.spec.ts`: the field mark, and the Languages list)
- [x] Changing the default language breaks no address (`tests/languages.spec.ts`)
- [x] The switcher keeps the shopper on the same product, with the cart unchanged
- [x] A new custom module is translatable by using `localizedText()`, with no other work (`builder/store/languages.test.ts`: a custom module's setting shows in the visitor's language)
