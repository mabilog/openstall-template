import { editorRoute } from "@/builder/auth/editor-route";
import { getInbox } from "@/builder/reviews";
import { isReviewId } from "@/builder/reviews/inbox";
import { ApiError } from "@/builder/storage/errors";

type Context = { params: Promise<{ id: string }> };

async function find({ params }: Context) {
  const { id } = await params;
  const inbox = getInbox();
  if (!inbox || !isReviewId(id)) throw new ApiError("not-found", "There is no such review");
  return { inbox, id };
}

/** One waiting review with its photos. editorRoute() says that nothing may keep a copy. */
export const GET = editorRoute<Context>(async (_request, _user, context) => {
  const { inbox, id } = await find(context);
  const found = await inbox.get(id);
  if (!found) throw new ApiError("not-found", "There is no such review");
  return Response.json({ review: found.review, photos: found.photos.map((photo) => Buffer.from(photo).toString("base64")) });
});

/** Rejected: gone at once, and there is no copy. */
export const DELETE = editorRoute<Context>(async (_request, _user, context) => {
  const { inbox, id } = await find(context);
  await inbox.remove(id);
  return Response.json({});
});
