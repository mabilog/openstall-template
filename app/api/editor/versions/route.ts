import { editorRoute } from "@/builder/auth/editor-route";
import { fileKind } from "@/builder/content/files";
import { getServices } from "@/builder/storage";
import { ApiError } from "@/builder/storage/errors";

/** The last 20 saves of one file, or of the whole store. */
export const GET = editorRoute(async (request) => {
  const file = new URL(request.url).searchParams.get("file");
  if (file !== null && !fileKind(file)) throw new ApiError("invalid-path", "That is not a content file");
  const { storage, publisher } = getServices();
  const versions = await storage.history(file, 20);
  const publishes = (await publisher?.history(20)) ?? [];
  // A publish always takes the newest save, so each one made the save just before it live.
  const published = new Set(publishes.filter(({ message }) => message.startsWith("Publish: ")).map(({ date }) => versions.find((version) => version.date <= date)?.revision));
  return Response.json({ versions: versions.map((version) => ({ ...version, published: published.has(version.revision) })) });
});
