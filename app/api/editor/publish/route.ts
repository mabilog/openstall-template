import { z } from "zod";
import { editorRoute, readJson } from "@/builder/auth/editor-route";
import { getServices, siteRole } from "@/builder/storage";
import { ApiError } from "@/builder/storage/errors";
import { goBack, publishSaved } from "@/builder/storage/publish";

function livePublisher() {
  const { storage, publisher } = getServices();
  if (!publisher || siteRole() !== "live") throw new ApiError("not-allowed", "Publishing works on the live site only");
  return { storage, publisher };
}

/** What a publish would change, and the earlier publishes. */
export const GET = editorRoute(async () => {
  const { storage, publisher } = livePublisher();
  const [compared, history] = await Promise.all([publisher.compare(), publisher.history(11)]);
  const changed = await Promise.all(
    compared.changed.map(async (path) => ({ path, author: (await storage.history(path, 1))[0]?.author ?? "" })),
  );
  return Response.json({ ...compared, changed, history });
});

const commit = z.string().regex(/^[0-9a-f]{40}$/);
const publishRequest = z.union([z.strictObject({ saved: commit, live: commit }), z.strictObject({ to: commit, live: commit })]);

export const POST = editorRoute(async (request, user) => {
  const { publisher } = livePublisher();
  const body = publishRequest.safeParse(await readJson(request));
  if (!body.success) throw new ApiError("invalid-request", z.prettifyError(body.error));
  return Response.json("to" in body.data ? await goBack(publisher, user, body.data) : await publishSaved(publisher, user, body.data));
});
