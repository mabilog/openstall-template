import { checkContent } from "@/builder/content/check";
import { parseContent } from "@/builder/content/parse";
import { readContentFiles } from "@/builder/content/read";

export async function main(): Promise<void> {
  const { files, images } = await readContentFiles(process.cwd());
  const { content, problems } = parseContent(files);
  const all = content ? checkContent(content, images) : problems;
  for (const { level, path, message } of all) console.log(`${level.toUpperCase()} ${path}: ${message}`);
  const errors = all.filter(({ level }) => level === "error").length;
  if (errors > 0) throw new Error(`${errors} content error(s)`);
  console.log(`Content is valid: ${Object.keys(files).length} files, ${all.length} warning(s)`);
}
