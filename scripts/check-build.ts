import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { runInNewContext } from "node:vm";

/** Text that only Puck's editor contains. */
const EDITOR_MARK = "puck-layer-tree-id";

type Manifest = { clientModules: Record<string, { chunks: string[] }>; entryJSFiles: Record<string, string[]> };

/** Runs after every build: shoppers must never download the editor. */
export async function main(): Promise<void> {
  const files = async (folder: string, end: string) => (await readdir(folder, { recursive: true })).filter((file) => file.endsWith(end)).map((file) => path.join(folder, file));
  const hasEditor = async (file: string) => (await readFile(file, "utf8")).includes(EDITOR_MARK);

  const scripts = await files(".next/static", ".js");
  // Without this the check would pass by itself once Puck renames the mark.
  if (!(await Promise.all(scripts.map(hasEditor))).includes(true)) throw new Error("The editor was not found in the build. Update EDITOR_MARK in scripts/check-build.ts.");

  // Next's own list of the scripts each route loads. Not the finished pages: Vercel moves those before this runs.
  const manifests = (await files(".next/server/app", "page_client-reference-manifest.js")).filter((file) => !path.relative(".next/server/app", file).startsWith("(editor)"));
  if (!manifests.some((file) => file.includes("[[...slug]]"))) throw new Error("The store's list of scripts was not found in the build.");
  const shared = JSON.parse(await readFile(".next/build-manifest.json", "utf8")) as { rootMainFiles: string[]; polyfillFiles: string[] };
  for (const manifest of manifests) {
    const context: { __RSC_MANIFEST?: Record<string, Manifest> } = {};
    runInNewContext(await readFile(manifest, "utf8"), context);
    const routes = Object.values(context.__RSC_MANIFEST ?? {});
    const own = routes.flatMap(({ clientModules, entryJSFiles }) => [...Object.values(clientModules).flatMap(({ chunks }) => chunks), ...Object.values(entryJSFiles).flat()]);
    if (own.length === 0) throw new Error(`${manifest} lists no scripts. Next may have changed its format.`);
    const used = new Set([...shared.rootMainFiles, ...shared.polyfillFiles, ...own].filter((file) => file.endsWith(".js")).map((file) => file.replace(/^\/_next\//, "")));
    for (const script of used) {
      if (await hasEditor(path.join(".next", script))) throw new Error(`${manifest} loads the editor, in ${script}`);
    }
  }
  console.log(`No editor code in ${manifests.length} store routes`);
}
