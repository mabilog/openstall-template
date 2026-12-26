import { fileKind, pagePath, serialize, TEMPLATE_PAGES } from "@/builder/content/files";
import { parseContent, type Files } from "@/builder/content/parse";

/**
 * Adds a redirect for every page whose address changed since the last save, and
 * drops redirects that a page now stands on or that lead to a deleted page.
 */
export function withRedirects(saved: Files, files: Files): Files {
  const before = parseContent(saved).content;
  const after = parseContent(files).content;
  if (!before || !after) return files;
  const slugs = new Set(Object.values(after.pages).map(({ slug }) => slug));
  const moved = Object.values(before.pages).filter(({ id, slug }) => slug && after.pages[id] && after.pages[id].slug !== slug);
  const redirects = [
    ...after.site.redirects.filter(({ from }) => !moved.some(({ slug }) => slug === from)),
    ...moved.map(({ id, slug }) => ({ from: slug, to: { kind: "page" as const, pageId: id } })),
  ].filter(({ from, to }) => !slugs.has(from) && (to.kind !== "page" || after.pages[to.pageId]));
  if (serialize(redirects) === serialize(after.site.redirects)) return files;
  return { ...files, "content/site.json": serialize({ ...after.site, redirects }) };
}

/** The page or template a file is, as the editor opens it. */
export const pageIdOf = (path: string) =>
  fileKind(path) === "page" ? path.slice("content/pages/".length, -".json".length) : (TEMPLATE_PAGES.find((id) => pagePath(id) === path) ?? null);
