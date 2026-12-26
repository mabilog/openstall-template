import { z } from "zod";
import { editorRoute, readJson, revisionFrom } from "@/builder/auth/editor-route";
import { getServices } from "@/builder/storage";
import { ApiError } from "@/builder/storage/errors";
import { save } from "@/builder/storage/save";

const saveRequest = z.strictObject({
  base: z.string(),
  changes: z.array(
    z.union([
      z.strictObject({ path: z.string(), content: z.string() }),
      z.strictObject({ path: z.string(), blob: z.string().regex(/^[0-9a-f]{40,64}$/) }),
      z.strictObject({ path: z.string(), deleted: z.literal(true) }),
    ]),
  ),
});

export const POST = editorRoute(async (request, user) => {
  const body = saveRequest.safeParse(await readJson(request));
  if (!body.success) throw new ApiError("invalid-request", z.prettifyError(body.error));
  revisionFrom(body.data.base);
  return Response.json(await save(getServices().storage, user, body.data));
});
