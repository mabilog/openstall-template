# Build plan

38 tasks in 7 steps. Dependencies decide when a task can start; among the tasks that can start, take the lowest number. A task can start when everything it depends on is done, so tasks without a shared dependency can run side by side in separate branches.

Each task file holds its goal, steps, traps and checks. The files in `context/` hold what several tasks share. `questions.md` holds the project’s owner's answers to the open points.


`status.md` says where the project stands: what is online, what was tried, what is still open, and what we learned.

These files replace the earlier document "Agent build instructions" where the two differ.

## Status

Mark a task with the date when all its checks pass. A task marked "built" has passed every check an agent can do, and waits for the **(person)** checks in its file. Other tasks may build on it.

### Step 1. Editor prototype

Proves that Puck fits. Nothing else starts until 1.5 is accepted.

| Done | Task | Depends on |
| --- | --- | --- |
| 23 Dec 2026 | [1.1 Project setup and store basics](tasks/1-1-project-setup.md) | - |
| 23 Dec 2026 | [1.2 First two modules and three blocks](tasks/1-2-first-modules.md) | 1.1 |
| 23 Dec 2026 | [1.3 Editor layout and previews](tasks/1-3-editor-layout.md) | 1.2 |
| 23 Dec 2026 | [1.4 Show per device and text size per device](tasks/1-4-device-settings.md) | 1.3 |
| Accepted by the project’s owner, 23 Dec 2026. [Some drag tests are open](decisions/puck.md) | [1.5 Test the prototype and decide on Puck](tasks/1-5-prototype-verdict.md) | 1.4 |

### Step 2. Content files

The editor saves real files on a local computer.

| Done | Task | Depends on |
| --- | --- | --- |
| 23 Dec 2026 | [2.1 Content files and validation](tasks/2-1-content-files.md) | 1.5 |
| 23 Dec 2026 | [2.2 Save to files on a local computer](tasks/2-2-local-save.md) | 2.1 |
| 23 Dec 2026 | [2.3 Pages](tasks/2-3-pages.md) | 2.2 |
| 23 Dec 2026 | [2.4 Images](tasks/2-4-images.md) | 2.2 |
| 23 Dec 2026 | [2.5 Copy, paste and reuse](tasks/2-5-copy-paste.md) | 2.3, 2.4 |

### Step 3. Sign-in, saving, environments and publishing

Owners save to QA and publish to the live site, safely.

| Done | Task | Depends on |
| --- | --- | --- |
| Built, 23 Dec 2026. Developer sign-in works; an owner has not been tried | [3.1 Sign-in and allowed users](tasks/3-1-sign-in.md) | 2.2 |
| 23 Dec 2026 | [3.2 Save to GitHub](tasks/3-2-github-save.md) | 3.1, 2.4 |
| Built, 23 Dec 2026. Works online; a failed QA build has not been tried | [3.3 Status, failed builds and conflicts](tasks/3-3-save-status.md) | 3.2 |
| 23 Dec 2026 | [3.4 Restore an earlier version](tasks/3-4-versions.md) | 3.3 |
| 23 Dec 2026 | [3.5 Local, QA and production](tasks/3-5-environments.md) | 3.2 |
| 23 Dec 2026 | [3.6 Locks](tasks/3-6-locks.md) | 3.1, 2.5, 3.4 |
| 23 Dec 2026 | [3.7 Publish](tasks/3-7-publish.md) | 3.3, 3.4, 3.5, 3.6 |

### Step 4. Styling and languages

Owners restyle and translate the store.

| Done | Task | Depends on |
| --- | --- | --- |
| 23 Dec 2026 | [4.1 Theme screen](tasks/4-1-theme.md) | 2.3, 2.4 |
| 23 Dec 2026 | [4.2 Style settings on every item](tasks/4-2-item-styles.md) | 4.1 |
| 23 Dec 2026 | [4.3 Custom CSS](tasks/4-3-custom-css.md) | 4.2 |
| 24 Dec 2026 | [4.4 English and French in the store](tasks/4-4-store-languages.md) | 2.3 |
| 24 Dec 2026 | [4.5 The editor in French, and the Text screen](tasks/4-5-editor-french.md) | 4.4 |

### Step 5. Store

Products, prices, countries, sorting, the cart, search and reviews.

| Done | Task | Depends on |
| --- | --- | --- |
| 24 Dec 2026 | [5.1 Catalogue](tasks/5-1-catalogue.md) | 2.1 |
| 24 Dec 2026 | [5.2 Products and Collections screens](tasks/5-2-product-screens.md) | 5.1, 2.4, 4.4 |
| 24 Dec 2026 | [5.3 Countries, menus and store settings](tasks/5-3-countries-menus.md) | 5.1, 4.4 |
| 24 Dec 2026 | [5.4 Product and collection pages](tasks/5-4-product-page.md) | 5.2, 5.3 |
| 24 Dec 2026 | [5.5 Cart page](tasks/5-5-cart.md) | 5.4 |
| 24 Dec 2026 | [5.6 Search](tasks/5-6-search.md) | 5.4 |
| 24 Dec 2026 | [5.7 Show reviews](tasks/5-7-reviews.md) | 5.4, 2.4, 3.6, 3.4, 3.7 |
| Built, 24 Dec 2026. An Android photo is left | [5.8 Write and approve reviews](tasks/5-8-write-a-review.md) | 5.7, 3.7 |

### Step 6. Full library

Every module and block, plus legal pages.

| Done | Task | Depends on |
| --- | --- | --- |
| 24 Dec 2026 | [6.1 Announcement bar, header and footer](tasks/6-1-header-footer.md) | 5.3, 5.5, 5.6, 4.2 |
| 24 Dec 2026 | [6.2 Content modules and blocks](tasks/6-2-content-modules.md) | 4.3, 4.4, 2.4, 5.3, 5.7 |
| 24 Dec 2026 | [6.3 Slideshow, gallery and video](tasks/6-3-media-modules.md) | 6.2 |
| 24 Dec 2026 | [6.4 Product and collection modules](tasks/6-4-store-modules.md) | 5.4, 6.2 |
| Built, 24 Dec 2026. A visit with a screen reader is left | [6.5 Legal pages, not found, search engines and accessibility](tasks/6-5-legal-and-search.md) | 5.8, 6.1, 6.2, 6.3, 6.4 |

### Step 7. Export, import and handover

Someone else can use it without help.

| Done | Task | Depends on |
| --- | --- | --- |
| 25 Dec 2026 | [7.1 Export and import](tasks/7-1-export-import.md) | 3.4, 3.6, 3.7, 6.4 |
| Built, 25 Dec 2026. The GitHub template comes after 7.3, and the editor's French is unread | [7.2 Sample cookie store and template](tasks/7-2-sample-store.md) | 6.5 |
| | [7.3 Guides and the handover test](tasks/7-3-guides-and-handover.md) | 7.1, 7.2, 3.5, 3.7, 4.5 |

Of 7.3, the guides and the security review were built on 26 December 2026. The tests with two people, the template on GitHub and the project’s owner's own words for the README are left.

## Order that matters

- **1.5 is a gate.** If Puck fails its essential tests, stop.
- **2.1 fixes the content format.** Text has a value per language from this point, although the language screens come in 4.4.
- **`StoreData` in 2.1 carries products, links and language** to every module. Modules never load their own data, because the preview runs in the browser.
- **3.1 comes before anything is deployed.** Until then the editor does not exist in production builds.
- **4.1 to 4.3 come before the library**, so modules are not written twice.

These can run side by side once their dependencies are done:

| After | Side by side |
| --- | --- |
| 2.2 | 2.3, 2.4, 3.1 |
| 2.3 | 4.1, 4.4 |
| 3.2 | 3.3, 3.5 |
| 5.1 and 4.4 | 5.2 (also needs 2.4), 5.3 |
| 5.4 | 5.5, 5.6, 5.7 (also needs 3.4, 3.6, 3.7) |

Side by side tasks must not both change a file in `context/`. Agree that change first.

## Things a person must set up

| Before | Needed |
| --- | --- |
| 1.1 | A private GitHub repository |
| 3.1 | A Google sign-in client with the project’s owner and the test Gmail account as test users |
| 3.2 | A GitHub token limited to the repository, from the owner of the Vercel account |
| 3.5 | A Vercel account linked to the same GitHub account |
| 5.8 | A private Vercel Blob store and one firewall rule |
| 7.2 | A French speaker to check the text; photos, or approval of the drawings |
| 7.3 | One developer and one non-developer who have not seen the project |

## Largest risks

| Risk | Where it is handled |
| --- | --- |
| Puck does not fit our layout | 1.5 |
| The editor is on the public internet | 3.1, and the server checks in 2.2 |
| A save or publish overwrites somebody's work | 3.2, 3.3, 3.7 |
| A release publishes unfinished content, or a publish moves unfinished code | 3.5, 3.7 |
| Custom CSS or an imported file is harmful | 4.3, 7.1 |
| Strangers send spam, bad photos or huge files through the review form | 5.8 |
| Scope grows | "Not in this MVP" in `context/product.md` |

## How to give a task to an agent

> Read AGENTS.md, then do task 2.4 in docs/tasks/2-4-images.md. Read the files it lists first. Do only this task. Report each check as passed or failed.
