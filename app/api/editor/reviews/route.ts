import { editorRoute } from "@/builder/auth/editor-route";
import { REVIEWS } from "@/builder/content/reviews";
import { getInbox } from "@/builder/reviews";
import { getServices } from "@/builder/storage";

/** The published reviews' IDs. On a developer's computer there is no live site, and the saved ones count. */
async function publishedIds(): Promise<Set<string>> {
  const { storage, publisher } = getServices();
  const { files } = publisher ? await publisher.readAll((await publisher.compare()).live) : await storage.readAll();
  const { reviews } = JSON.parse(files[REVIEWS] ?? '{"reviews":[]}') as { reviews: { id: string }[] };
  return new Set(reviews.map(({ id }) => id));
}

/** What waits. A review that is on the live site has arrived, so it goes from the list here, and only here. */
export const GET = editorRoute(async () => {
  const inbox = getInbox();
  const all = (await inbox?.list()) ?? [];
  const published = all.length > 0 ? await publishedIds() : new Set<string>();
  await Promise.all(all.filter(({ id }) => published.has(id)).map(({ id }) => inbox!.remove(id)));
  return Response.json({ isOpen: inbox !== null, waiting: all.filter(({ id }) => !published.has(id)) });
});
