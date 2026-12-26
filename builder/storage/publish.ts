import "server-only";
import type { User } from "@/builder/auth/users";
import { checkContent, itemLists } from "@/builder/content/check";
import { describeFile } from "@/builder/content/describe";
import { imagePath } from "@/builder/content/files";
import { normalizeFile, parseContent, parseFile, type Files } from "@/builder/content/parse";
import { lostReviewPhotos, REVIEWS } from "@/builder/content/reviews";
import type { Review } from "@/builder/content/schemas";
import { walkItems } from "@/builder/content/walk";
import { definitions } from "@/builder/store/definitions";
import { ApiError } from "./errors";
import type { Publisher } from "./types";

/** Refuses content the live site could not show. */
function checkForLive(files: Files, images: string[]): void {
  const { content, problems, newer } = parseContent(files);
  if (newer) throw new ApiError("release-in-progress", "The saved content has a newer format than the live site knows");
  const errors = (content ? checkContent(content, images) : problems).filter(({ level }) => level === "error");
  if (!content || errors.length > 0) throw new ApiError("invalid-content", "The content has errors", errors);
  const unknown: { path: string; message: string }[] = [];
  for (const { path, items } of itemLists(content)) {
    walkItems(items, ({ type }) => {
      if (!definitions[type]) unknown.push({ path, message: `${type} on ${describeFile(path, files)}` });
    });
  }
  if (unknown.length > 0) throw new ApiError("not-live-yet", "The live site has no code for some modules", unknown);
}

export async function publishSaved(publisher: Publisher, user: User, { saved, live }: { saved: string; live: string }): Promise<{ revision: string }> {
  const { files, images } = await publisher.readAll(saved);
  checkForLive(files, images);
  if ((await publisher.build(saved)) === "failed") throw new ApiError("build-failed", "The QA site could not be built from this content");
  const names = (await publisher.compare()).changed.map((path) => describeFile(path, files));
  const message = `Publish: ${names.slice(0, 5).join(", ")}${names.length > 5 ? ` and ${names.length - 5} more` : ""}`;
  return publisher.publish({ saved, live, message, editedBy: user.name });
}

const reviewsIn = (text: string | undefined): Review[] => (text ? ((parseFile(REVIEWS, text).value as { reviews: Review[] } | null)?.reviews ?? []) : []);

export async function goBack(publisher: Publisher, user: User, { to, live }: { to: string; live: string }): Promise<{ revision: string }> {
  const [old, now] = await Promise.all([publisher.readAll(to), publisher.readAll(live)]);
  // The reviews stay as they are now. One that was deleted, perhaps because its writer asked, must not come back.
  const { [REVIEWS]: oldReviews, ...others } = old.files;
  const files = Object.fromEntries(Object.entries({ ...others, ...(now.files[REVIEWS] && { [REVIEWS]: now.files[REVIEWS] }) }).map(([path, text]) => [path, normalizeFile(path, text).text]));
  const { content } = parseContent(files);
  const lost = content ? lostReviewPhotos(reviewsIn(oldReviews), content) : [];
  const kept = reviewsIn(files[REVIEWS]).flatMap(({ photos }) => photos.map(({ src }) => imagePath(src)));
  checkForLive(files, [...old.images.filter((path) => !lost.includes(path)), ...kept]);
  return publisher.goBack({ to, live, files, keep: [REVIEWS, ...kept, ...lost], editedBy: user.name });
}
