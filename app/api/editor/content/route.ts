import { editorRoute, revisionFrom } from "@/builder/auth/editor-route";
import { getServices, siteRole } from "@/builder/storage";

/** Every content file, now or at an earlier revision. */
export const GET = editorRoute(async (request, { name, role }) => {
  const revision = revisionFrom(new URL(request.url).searchParams.get("revision"));
  const content = await getServices().storage.readAll(revision);
  return Response.json({ ...content, user: { name, role }, site: siteRole() });
});
