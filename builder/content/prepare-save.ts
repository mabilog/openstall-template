import { checkContent } from "./check";
import { fileKind, isImagePath, isUploadPath } from "./files";
import { normalizeFile, parseContent, type Files, type Problem } from "./parse";
import type { Content } from "./schemas";

export type FileChange =
  | { path: string; content: string }
  | { path: string; blob: string } // an image already sent with putImage
  | { path: string; deleted: true };

export type Prepared =
  | { ok: false; code: "invalid-path" | "invalid-content"; problems: Problem[] }
  | { ok: true; changes: FileChange[]; files: Files; content: Content; problems: Problem[] };

/** Checks changes against the content they would be added to. Keeps only real changes. */
export function prepareSave(current: { files: Files; images: string[] }, changes: FileChange[]): Prepared {
  const allowed = (change: FileChange) =>
    "content" in change ? fileKind(change.path) : "blob" in change ? isUploadPath(change.path) : fileKind(change.path) || isImagePath(change.path);
  const refused = changes.filter((change) => !allowed(change));
  if (refused.length > 0) {
    const problems = refused.map(({ path }) => ({ path, message: "may not be written by the editor", level: "error" as const }));
    return { ok: false, code: "invalid-path", problems };
  }

  const files = { ...current.files };
  const images = new Set(current.images);
  const problems: Problem[] = [];
  const real: FileChange[] = [];
  for (const change of changes) {
    const { path } = change;
    if ("content" in change) {
      const normal = normalizeFile(path, change.content);
      problems.push(...normal.problems);
      if (files[path] === normal.text) continue;
      files[path] = normal.text;
      real.push({ path, content: normal.text });
    } else if ("blob" in change) {
      if (images.has(path)) continue; // the name holds a hash of the photo, so it is the same photo
      images.add(path);
      real.push(change);
    } else if (images.delete(path) || files[path] !== undefined) {
      delete files[path];
      real.push(change);
    }
  }
  if (problems.length > 0) return { ok: false, code: "invalid-content", problems };

  const parsed = parseContent(files);
  if (!parsed.content) return { ok: false, code: "invalid-content", problems: parsed.problems };
  const all = checkContent(parsed.content, [...images]);
  if (all.some(({ level }) => level === "error")) return { ok: false, code: "invalid-content", problems: all };
  return { ok: true, changes: real, files, content: parsed.content, problems: all };
}

