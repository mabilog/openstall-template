---
name: openstall-editor-api
description: Add or change a route under app/api/editor/ (save, publish, images, content, status, versions, reviews), or the public POST /api/reviews. Use for any route that reads or changes owner content, or any server code in builder/auth, builder/storage or builder/reviews.
---

# Openstall: write an editor API route

Every route under `/api/editor/` must check the signed-in user on the server, on every request. Hiding a button is not a check. Read `docs/context/architecture.md` ("Routes" and the error table) before the first change.

## The pattern

Look at `app/api/editor/save/route.ts`. Every route follows it:

```ts
import { z } from "zod";
import { editorRoute, readJson, revisionFrom } from "@/builder/auth/editor-route";
import { ApiError } from "@/builder/storage/errors";

const request = z.strictObject({ ... });

export const POST = editorRoute(async (req, user) => {
  const body = request.safeParse(await readJson(req));
  if (!body.success) throw new ApiError("invalid-request", z.prettifyError(body.error));
  // ... call builder/storage code here, never from the route itself
  return Response.json(result);
});
```

What `editorRoute` already does for you:

- `requireUser` runs first. A signed-out visitor gets 401 `signed-out`. A stranger, or an unverified email, gets 403 `not-allowed`.
- On any method other than GET, a request whose `Origin` is another host gets 403.
- Any error becomes the shared error shape. Unknown errors are logged and become `github-unavailable`, which the table in `architecture.md` maps to 502.
- Responses are `cache-control: private, no-store` unless the route sets its own.

What you must do yourself:

- Validate the body with `z.strictObject`. Unknown keys are refused.
- Read bodies with `readJson` or `readBody`. They refuse anything over 4 MB.
- Check a revision from the request with `revisionFrom`, which only accepts a 40 to 64 character hex string.
- Use `user.role` for owner-only actions, and compare it on the server, never with a value from the request.
- Put the checks in `builder/storage/save.ts` or `publish.ts` (content, locks, revisions). Do not call `commit()` or `publish()` from a route.

## Errors

- Only use codes from the table in `docs/context/architecture.md`. Do not invent a code.
- For a new code, add it to that table and add an `error.<code>` key to `builder/editor/messages/en.json`, in the same commit. `errorText()` falls back to `error.unknown` without it.
- `message` is for developers and may be in English. What the owner sees comes from the code and `en.json`.

## Tests

`builder/auth/routes.test.ts` finds every file matching `app/api/editor/**/route.ts`, so a new route is tested automatically. It checks, for each method, that:

- a signed-out visitor, a stranger and an unverified person are refused, and GitHub is not touched;
- allowed people get through.

Add route-specific tests in that file or beside the storage code, for the new behaviour. Do not change the generic tests to make a new route pass.

## Public route

`POST /api/reviews` is the only public route that stores anything. It may only add to the waiting list. It must not change content, must not be able to read the list, and must enforce the limits in `docs/questions.md` (photos up to 3, 1 MB each).

## Never

- Trust a role, email or revision from the request body.
- Import `builder/storage/`, `builder/auth/` or `builder/reviews/` from browser code. The editor calls the route instead.
- Write code files. The editor writes only `content/` and `public/images/`.

Then run the gate in `openstall-verify`. Routes touch GitHub or disk, so run `npm run test:unit` and `npm test`.
