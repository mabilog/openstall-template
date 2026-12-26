# 3.1 Sign-in and allowed users

**Goal:** only people on the list can open the editor or change anything.

**Depends on:** 2.2
**Read first:** `context/architecture.md`, `questions.md` (6, 8, 9)

## Setup a person must do first

A Google sign-in client with these return addresses: local, QA and production, each ending in `/api/auth/callback/google`. While the Google app is in testing mode, add both accounts as test users there: The project’s owner's and the Gmail account made for testing. The first goes in `EDITOR_DEVELOPERS`, the second in `EDITOR_OWNERS`.

## Steps

1. better-auth with Google and no database. Its documentation calls this stateless mode: the session is kept in an encrypted cookie.
2. Environment variables: `EDITOR_DEVELOPERS` and `EDITOR_OWNERS`, comma-separated emails, plus the Google and session secrets and the site's address.
3. `builder/auth/require-user.ts`: returns `{ email, role }` or refuses. It reads the session and checks the list again on every request.
4. Use it in the editor layout, every editor page and every route under `/api/editor/`.
5. Sign-in page, "not allowed" page with the address used and a sign-out button, and the person's menu in the top bar.
6. Remove the production lock from task 1.3 only when the checks below pass.
7. Local development skips sign-in as a developer, only when `NODE_ENV` is `development` and no Google settings exist.

## Watch for

- Without a database, a session cannot be cancelled one by one. Removing someone from the list and redeploying shuts them out, because the list is checked on every request. Keep sessions to 7 days.
- Compare emails in lower case. Accept only addresses Google marks as verified.
- A missing or empty list means nobody, never everybody.
- An email on both lists is a developer.
- If the session ends during editing, keep the draft and let the person sign in again in another tab.
- Do not rely on `proxy.ts` as the only check. A layout check is not enough either, because Next.js can load a page without running its layout again. Check in each page and each route.

## Checks

- [ ] **(person)** The test Gmail account signs in as an owner, and the project’s owner's as a developer
- [ ] Tests use a fake Google or a signed test session, never a real account
- [ ] A test calls every `/api/editor/` route signed out (401) and as a stranger (403). It finds routes from the folder, so new ones are covered automatically
- [ ] A signed-out visitor to `/editor` sees sign-in and receives no content
- [ ] Removing an email from the list blocks that person although their cookie is still valid
- [ ] The local shortcut cannot be switched on in a production build
- [ ] `/editor/preview` is protected in the same way
- [ ] No secret appears in the browser's JavaScript
