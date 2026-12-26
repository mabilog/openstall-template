import { editorRoute, revisionFrom } from "@/builder/auth/editor-route";
import { isImagePath } from "@/builder/content/files";
import { getServices } from "@/builder/storage";
import { ApiError } from "@/builder/storage/errors";

const TYPES: Record<string, string> = { webp: "image/webp", jpg: "image/jpeg", png: "image/png", svg: "image/svg+xml" };

/** A saved photo that may not be on this site yet. Names hold a hash, so it can be kept by the browser. */
export const GET = editorRoute<{ params: Promise<{ name: string }> }>(async (request, _user, { params }) => {
  const path = `public/images/${(await params).name}`;
  const revision = revisionFrom(new URL(request.url).searchParams.get("revision"));
  const bytes = isImagePath(path) ? await getServices().storage.readImage(path, revision) : null;
  if (!bytes) throw new ApiError("not-found", "There is no such photo");
  return new Response(new Uint8Array(bytes), {
    headers: {
      "content-type": TYPES[path.split(".").pop()!]!,
      "cache-control": "private, max-age=86400",
      "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      "x-content-type-options": "nosniff",
    },
  });
});
