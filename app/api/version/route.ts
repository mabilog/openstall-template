export const dynamic = "force-dynamic";

/** The commit the running site was built from. Public. */
export function GET(): Response {
  return Response.json({ commit: process.env.VERCEL_GIT_COMMIT_SHA ?? null }, { headers: { "cache-control": "no-store" } });
}
