import sharp from "sharp";
import { editorRoute, readBody } from "@/builder/auth/editor-route";
import { getServices } from "@/builder/storage";
import { ApiError } from "@/builder/storage/errors";

const MAX_SIDE = 2400;

/** Takes one photo. It is stored, but not part of the site until a save names it. */
export const POST = editorRoute(async (request) => {
  const bytes = await readBody(request);
  const photo = await sharp(bytes, { limitInputPixels: MAX_SIDE * MAX_SIDE }).metadata().catch(() => null);
  if (!photo || (photo.format !== "jpeg" && photo.format !== "webp")) throw new ApiError("invalid-content", "Only JPEG and WebP photos");
  if (Math.max(photo.width, photo.height) > MAX_SIDE) throw new ApiError("invalid-content", `At most ${MAX_SIDE} px on the long side`);
  return Response.json(await getServices().storage.putImage(bytes));
});
