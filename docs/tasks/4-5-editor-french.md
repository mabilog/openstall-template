# 4.5 The editor in French, and the Text screen

**Goal:** an owner can work entirely in French, and edit fixed store text such as "Add to cart".

**Depends on:** 4.4
**Read first:** `context/puck.md` (editor language)

## Two different things

| | Editor language | Content language |
| --- | --- | --- |
| Changes | Buttons and labels of the editor | The text being edited and previewed |
| Chosen in | The person's menu | The top bar |
| Kept in | That browser | Not kept; starts at the store's default |

They are independent. Someone can use the editor in French while writing English text.

## Steps

1. Write `builder/editor/messages/fr.json`. The English file exists since task 1.3; move over any text that escaped it.
2. Translate Puck's own labels with its `dictionary`.
3. Module, block and setting labels: `label` accepts a string or `{ en, fr }`. A plain string is allowed, so a developer can write a private module in one language.
4. Error messages: translate by the server's `code`.
5. Text screen: every fixed store text, grouped by place (cart, product, header), both languages side by side, with search and "Back to original".

## Watch for

- Some texts have slots, such as "Spend {amount} more for free shipping". Refuse to save if a slot was removed or misspelled.
- Plurals differ. French treats 0 as singular.
- The French is a draft until a French speaker has read it. Say so in your report; the French speaker in task 7.2 checks it.

## Checks

- [x] With the editor in French, no English remains on any screen. Automate it with a fake language that marks every string (`tests/french.spec.ts`. The two sign-in screens are not in it, because the tests run without a sign-in; they were read by hand)
- [x] Adding a third editor language needs only new text files and one entry in a list (`builder/editor/messages/languages.ts`; the made-up language in the tests is a third one)
- [x] A changed "Add to cart" appears in the store in that language only
- [x] Longer French labels do not break the left panel (`tests/french.spec.ts`)
