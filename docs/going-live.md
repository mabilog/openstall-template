# Going live

For the developer who sets up a store, once. Plan about an hour. You need accounts at [GitHub](https://github.com), [Vercel](https://vercel.com) and [Google Cloud](https://console.cloud.google.com). The free plans are enough to start; read their terms on commercial use.

You get two sites from one repository:

| | Test site (QA) | Live site |
| --- | --- | --- |
| Branch | `qa` | `main` |
| Who sees it | People on your Vercel team | Everybody |
| Holds | All that is saved | What was published |
| Who edits there | Developers, to try new code | Owners, every day |

Both save to the branch `qa`. Only the live site can publish.

## 1. GitHub

1. Have your store in a private repository of your own. The same person should own the GitHub and the Vercel account: Vercel's free plan builds commits to a private repository only when their author owns the Vercel account.
2. Make the branch for the test site:

```bash
git push origin main:qa
```

3. Make the token that the editor saves with. On GitHub: **Settings**, **Developer settings**, **Personal access tokens**, **Fine-grained tokens**, **Generate new token**.
   - Repository access: only this repository.
   - Permissions: **Contents**, read and write. **Deployments**, read. **Commit statuses**, read.
   - Copy the token to a password manager; GitHub shows it once. Note its last day, because saving stops then.

## 2. Vercel

1. Press **Add New**, **Project**, and import the repository. The first build may finish without any setting: the store works, and the editor cannot be used yet.
2. The production branch is `main`. Note the address Vercel gives it, or add your own domain under **Settings**, **Domains**.
3. In the same place, add a second address for the branch `qa`, such as the first one with `-qa` in its name.
4. Under **Settings**, **Deployment Protection**, turn on Vercel Authentication for preview deployments. Then nobody else sees the test site.

`vercel.json` already limits the builds to these two branches.

## 3. Google

Google only proves who somebody is. Your own list decides who may edit.

1. In Google Cloud, make a project.
2. Set up the consent screen for **External** users: the name of the store and your email address.
3. While it is in testing, add every person who will edit, yourself included, as a **test user**.
4. Make an **OAuth client** of the type **Web application**. Add these return addresses, exactly:
   - `https://<live address>/api/auth/callback/google`
   - `https://<QA address>/api/auth/callback/google`
5. Copy the client ID and the client secret.

## 4. Settings in Vercel

Under **Settings**, **Environment Variables**. Set each one twice: for **Production** (live) and for **Preview** (QA). Mark the secrets as sensitive.

| Variable | What it is | Live | QA |
| --- | --- | --- | --- |
| `GOOGLE_CLIENT_ID` | From Google | the ID | the same |
| `GOOGLE_CLIENT_SECRET` | From Google. Secret | the secret | the same |
| `BETTER_AUTH_SECRET` | Locks the sign-in cookies. Secret. Make one with `openssl rand -base64 32` | one | another one |
| `BETTER_AUTH_URL` | This site's own address, with `https://` and no slash at the end | the live address | the QA address |
| `EDITOR_DEVELOPERS` | Email addresses of developers, with commas between them | yours | yours |
| `EDITOR_OWNERS` | Email addresses of owners. Empty means nobody | the owners | empty |
| `GITHUB_TOKEN` | From step 1. Secret | the token | the same |
| `GITHUB_REPOSITORY` | `owner/name` | yours | the same |
| `CONTENT_BRANCH` | Where Save writes | `qa` | `qa` |
| `LIVE_BRANCH` | Where Publish writes | `main` | `main` |
| `SITE_ROLE` | Which of the two this is | `live` | `qa` |
| `BLOB_READ_WRITE_TOKEN` | Key of the storage for reviews | Vercel sets it in step 5 | Vercel sets it in step 5 |

Never put these in the repository. On your own computer you need none of them.

**A change to a setting works only after a redeploy**, also when you add or remove a person.

## 5. Reviews

Leave this out if the store takes no reviews: without the storage there is no review form.

1. In Vercel, **Storage**, create a **Blob** store with **private** access. Connect it to the project for Production and Preview. Vercel sets its key.
2. In **Firewall**, add one rule: when the path is `/api/reviews` and the method is `POST`, limit to 5 requests in 10 minutes for each IP address, then deny.

QA and live keep their waiting reviews in separate folders.

## 6. Redeploy and protect

1. In Vercel, **Deployments**, redeploy the newest one of `main` and the newest one of `qa`.
2. On GitHub, add a rule for `main`: pull requests must pass the jobs `checks` (Checks) and `content` (Release check). Let the token's account push without one, because Publish commits to `main` directly.

## 7. Try it

1. Open `https://<live address>/editor` and sign in. Try an address that is not on the list too: it is refused.
2. Change a word and press **Save**. After a few minutes QA shows it, and the live site does not.
3. Open QA in a private window. It asks for a Vercel sign-in. It also tells search engines to stay away (`X-Robots-Tag: noindex`).
4. Press **Publish**, then **Publish now**. The live site shows the change a few minutes later.
5. Send a review with a photo from a phone. It appears under Shop, Reviews, Waiting. Reject it.
6. Send six reviews within ten minutes. The sixth is refused. Reject the others.
7. In the editor, go through Shop, **Before launch**: it lists sample texts that are still there. The legal pages are examples, not legal advice.

Then give the owners the [owner's guide](owner-guide.md) ([in French](owner-guide.fr.md)). New code goes live as [releasing.md](releasing.md) says.

## If something does not work

| You see | Look at |
| --- | --- |
| "Saving is not set up on this site" | `GITHUB_TOKEN` or `GITHUB_REPOSITORY` is missing on that site |
| "Signing in did not work" | You are on another address than `BETTER_AUTH_URL`, or the return address is not listed at Google. Vercel's one-off addresses never work |
| The sign-in button does nothing, or 404 | One of the four sign-in settings is missing: both `GOOGLE_`, both `BETTER_AUTH_` |
| "This address cannot use the editor" | The address is not in `EDITOR_DEVELOPERS` or `EDITOR_OWNERS`, or you did not redeploy |
| The live site is marked QA, or Publish is refused | `SITE_ROLE` is not `live` for Production |
| QA can be found by search engines | `SITE_ROLE` is not `qa` for Preview |
| "GitHub refused access" | The token has expired. Make a new one and redeploy |
| A save works, but nothing builds | The token belongs to somebody else than the owner of the Vercel account |
| No review form | The storage is not connected to that site, or you did not redeploy |

If a secret has leaked, make a new one where it came from, change it in Vercel and redeploy. A new `BETTER_AUTH_SECRET` signs everybody out.
