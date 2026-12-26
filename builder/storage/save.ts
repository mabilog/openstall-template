import "server-only";
import { describeFile } from "@/builder/content/describe";
import { findLockViolations } from "@/builder/content/locks";
import { parseContent } from "@/builder/content/parse";
import { prepareSave, type FileChange } from "@/builder/content/prepare-save";
import { findReviewEdits } from "@/builder/content/reviews";
import type { User } from "@/builder/auth/users";
import { ApiError } from "./errors";
import type { Storage } from "./types";

/** Checks a save in the order given in docs/tasks/2-2-local-save.md, then writes it. */
export async function save(storage: Storage, user: User, { base, changes }: { base: string; changes: FileChange[] }): Promise<{ revision: string }> {
  const current = await storage.readAll();
  const before = parseContent(current.files);
  if (before.newer) throw new ApiError("release-in-progress", "The saved content has a newer format than this site knows");
  const prepared = prepareSave(current, changes);
  if (!prepared.ok) throw new ApiError(prepared.code, "The changes were refused", prepared.problems.filter(({ level }) => level === "error"));
  const edits = findReviewEdits(before.content?.reviews ?? [], prepared.content.reviews);
  if (edits.length > 0) throw new ApiError("invalid-content", "A review was changed", edits);
  if (user.role === "owner" && before.content) {
    const violations = findLockViolations(before.content, prepared.content);
    if (violations.length > 0) throw new ApiError("locked", "A locked part was changed", violations);
  }
  if (current.revision !== base) {
    const changed = await storage.changedSince(base);
    if (changed === null || changed.length > 0) {
      const details = (changed ?? []).slice(0, 10).map(async (path) => {
        const [last] = await storage.history(path, 1);
        return { path, message: last ? `${last.author}|${last.date}` : "" };
      });
      throw new ApiError("content-changed", "Somebody else saved since this editor opened", await Promise.all(details));
    }
  }
  if (prepared.changes.length === 0) return { revision: current.revision };
  const names = prepared.changes.map(({ path }) => describeFile(path, { ...current.files, ...prepared.files }));
  const message = `Content: ${names.slice(0, 5).join(", ")}${names.length > 5 ? ` and ${names.length - 5} more` : ""}`;
  return storage.commit({ base: current.revision, changes: prepared.changes, message, editedBy: user.name });
}
