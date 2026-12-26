# 6.2 Content modules and blocks

**Goal:** the everyday building blocks for pages without products.

**Depends on:** 4.3, 4.4, 2.4, 5.3, 5.7
**Read first:** `context/writing-a-module.md`

## Modules

| Module | Holds | Settings beyond the shared ones |
| --- | --- | --- |
| Hero (extend) | Heading, text, button | Background or side image, a second image for mobile, darken the image 0 to 80%, content position |
| Image with text | Heading, text, button | Image left or right, image width (third, half, two thirds), image shape, order on mobile |
| Rich text | Heading, text, button, divider, shipping rates | Content width |
| Multicolumn (extend) | Per column: heading, text, button, image, icon | 2 to 4 columns, 1 or 2 on mobile |
| FAQ | Question rows | Open the first, one open at a time |
| Testimonials | Testimonial cards | 1 to 3 columns |
| Custom section | Any content block | Row or column direction, gap, content width |

## Rows and cards

They hold fixed fields and no other blocks.

| Item | Fields |
| --- | --- |
| Question row | Question, answer with formatting |
| Testimonial card | Quote, name, detail, photo, stars 0 to 5 (0 hides them) |

## Content blocks

| Block | Settings |
| --- | --- |
| Heading, text, button | Already final from tasks 2.1 and 5.3; polish only |
| Image | Photo, description, shape, width, link |
| Icon | One from a set of about 40 stored in the project; size; decorative or named |
| Divider | Thickness, width |
| Spacer | Height step on desktop and mobile |
| Shipping rates | The flat rate and free-shipping limit from the store settings, for the visitor's country |

## Watch for

- FAQ uses `<details>` or real buttons with the right states. The answers stay in the HTML when closed.
- Text on a photo: the darken setting starts at 40%, and the contrast hint says the editor cannot measure photos.
- The starter testimonials must be obviously placeholders ("Replace with a real customer quote"). Never invent real-looking reviews. Testimonials are quotes the owner types; shoppers' reviews are task 5.7.
- Icons need a licence that allows inclusion; keep its text.
- New settings on existing modules must be optional with a default, so saved pages keep working. A renamed or changed setting needs a migration.

## Checks

- [x] The checklist in `writing-a-module.md` passes for each
- [x] Screenshot tests at 360, 768 and 1280 px, in both languages, in all three schemes
- [x] Each module has default content that looks finished when added
- [x] The first image on a page is not lazy loaded and the rest are
