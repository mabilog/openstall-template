# Decision: build the editor on Puck

Puck 0.24.3. The project’s owner saw the draft and agreed to continue on 23 December 2026.

"Test" means a real mouse in Playwright, in `tests/editor.spec.ts`, on 23 December 2026.

| # | Test | Chromium | Firefox | WebKit |
| --- | --- | --- | --- | --- |
| 1 | Drag a heading from the hero to a column in the preview | Pass | Pass | Pass |
| 2 | The same in the structure list | Pass | Pass | Pass |
| 3 | Drop a block at page level | Pass in the list. In the preview, by script on the draft only | Pass in the list | Pass in the list |
| 4 | Drop a module inside a module | Pass in the list | Pass in the list | Pass in the list |
| 5 | Drag while the preview is scaled down | Pass | Pass | Pass |
| 6 | Drag next to an item hidden on this device | By script on the draft only | Not run | Not run |
| 7 | Reorder two modules | Pass in the list. In the preview, by script on the draft only | Pass in the list | Pass in the list |
| 8 | Lower the columns and raise them again | Pass | Pass | Pass |
| 9 | No empty top-level area accepts drops | Pass | Pass | Pass |
| 10 | Reorder with the keyboard, by our Move buttons | Pass | Pass | Pass |
| 11 | Drag to a module that is off screen | Not run | Not run | Not run |

The workarounds are listed under "Traps we already hit" in `context/puck.md`. None uses Puck's experimental overrides.

## Still open

- Test 11, and tests 3, 6 and 7 in the preview in all three browsers.
- **(person)** Tests 1, 3 and 5 by hand in Safari on a Mac. WebKit is close to Safari and not the same.
