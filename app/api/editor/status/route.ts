import { editorRoute } from "@/builder/auth/editor-route";
import { getServices, siteRole } from "@/builder/storage";

/** Where the saved content and the live site stand. */
export const GET = editorRoute(async () => {
  const { storage, publisher } = getServices();
  if (!publisher) return Response.json({ saved: { revision: await storage.head(), build: "unknown" }, live: null });
  const [{ saved, live, changed }, [last]] = await Promise.all([publisher.compare(), publisher.history(1)]);
  // Only the live site itself knows which commit it runs.
  const running = siteRole() === "live" ? process.env.VERCEL_GIT_COMMIT_SHA : undefined;
  const published = last?.revision ?? live;
  const [savedBuild, liveBuild, isRunning] = await Promise.all([
    publisher.build(saved),
    publisher.build(published),
    running ? publisher.contains(running, published) : null,
  ]);
  return Response.json({
    saved: { revision: saved, build: savedBuild },
    live: { revision: live, changed, build: isRunning ? "done" : liveBuild, running: isRunning, publishedAt: last?.date ?? null },
  });
});
