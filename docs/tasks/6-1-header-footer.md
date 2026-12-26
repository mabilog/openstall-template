# 6.1 Announcement bar, header and footer

**Goal:** the parts shown on every page.

**Depends on:** 5.3, 5.5, 5.6, 4.2
**Read first:** `context/writing-a-module.md`, `questions.md` (2)

## Modules

| Module | Accepts | Settings |
| --- | --- | --- |
| Announcement bar | Text, button | Scheme. Several texts change every 5 to 10 seconds |
| Header | Logo, menu, search, language switcher, country switcher, cart link | Logo left or centre; fixed on scroll: never, always, when scrolling up; line below |
| Footer | Menu, text, social links | Columns, scheme, small print line, email link |

## Store-wide blocks

| Block | Settings |
| --- | --- |
| Logo | Uses the theme's logo, or the store name when there is none |
| Menu | Which menu |
| Language switcher | Names or short codes. Each language is written in its own language |
| Country switcher | Country name with currency |
| Search | From task 5.6. Icon or box |
| Cart link | Icon, word or both, with the count |
| Social links | Network and address; name read by screen readers |

## Steps

1. Extend the plain Header and Footer from task 2.1 and add the rest of the three modules and seven blocks. They live in the root slots `before` and `after`.
2. Mobile menu: a drawer that holds the menu and both switchers. Search and the cart stay visible outside it.
3. A "Skip to content" link as the first thing on the page.

## Watch for

- The drawer keeps focus inside, closes with Escape and returns focus to its button.
- Dropdowns open with click and keyboard, not only by hovering.
- The changing announcement has a pause button and does not move for people who ask for less motion.
- A fixed header must not cover the target of an in-page link or the focused element.
- Long store names and French menu labels at 1024 px.

## Checks

- [x] The header works at 360, 768, 1024 and 1280 px, in both languages, with 8 menu links
- [x] Everything can be reached and used with the keyboard alone
- [x] Header and footer can be edited and not deleted
- [x] The current page is marked in the menu, for screen readers too
