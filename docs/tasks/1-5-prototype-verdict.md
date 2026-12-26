# 1.5 Test the prototype and decide on Puck

**Goal:** proof that Puck does what this product needs, before anything is built on it.

**Depends on:** 1.4
**Read first:** `context/puck.md`

## What is already known

The draft was driven in Chrome with real mouse movements on 23 December 2026. `tests/editor.spec.ts` in the draft covers tests 1, 2, 3 in the list, 5, 9 and the list half of 7. The other passes were tried by script but are not in that file yet. Run everything again, since the code changes in 1.1 to 1.4.

| # | Test | Draft in Chrome |
| --- | --- | --- |
| 1 | Drag a heading from the hero to a column in the preview | Passed |
| 2 | The same in the structure list | Passed |
| 3 | Drop a block at page level, in the preview and in the list. It must be refused | Passed, once the "default-zone" row was hidden |
| 4 | Drop a module inside a module. It must be refused | Open |
| 5 | Drag while the preview is scaled down. The item lands where the marker showed | Passed at 86% |
| 6 | Drag next to an item that is hidden on the current device | Passed |
| 7 | Reorder two modules in both places | Passed. In the preview, by the module's edge |
| 8 | Lower the columns from 3 to 2 and raise them again. The content returns | Open |
| 9 | No empty top-level area accepts drops | Failed at first; fixed with CSS |
| 10 | Reorder with the keyboard only, by our Move buttons | Open. Puck's own keyboard dragging in the list did not move a module |
| 11 | Drag to a module that is off screen. The panel or preview scrolls | Open |

## Steps

1. Finish the open tests and run all of them in Chromium, Firefox and WebKit with `npm run test:browsers`.
2. Run the checks of tasks 1.1 to 1.4 again.
3. Write `docs/decisions/puck.md`: each test, pass or fail in each browser, workarounds used, and a recommendation.
4. Update the "Tested" marks in `context/puck.md`.

## If something fails

Tests 1, 3 and 5 are essential. If one fails and no workaround holds without Puck's experimental overrides, stop. Report it with a recording from Playwright. The fallback is our own editor on `@dnd-kit/react`; the components, settings and content format stay the same.

## Checks

- [ ] All eleven tests have a written result in three browsers
- [ ] The essential tests pass in all three
- [ ] **(person)** The essential tests tried by hand, in Safari on a Mac if there is one, since WebKit in Playwright is close to Safari but not the same
- [ ] **(person)** the project’s owner has seen the prototype and agreed to continue
