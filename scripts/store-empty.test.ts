import { execFileSync } from "node:child_process";
import { cp, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, expect, test, vi } from "vitest";
import { checkContent } from "@/builder/content/check";
import { normalizeFile } from "@/builder/content/parse";
import { readContentFiles } from "@/builder/content/read";
import { contentOf } from "@/tests/helpers/content";
import { SAMPLE } from "@/tests/helpers/reset-store";
import { main } from "./store-empty";

afterEach(() => vi.restoreAllMocks());

test("empties a store that Git has, and refuses one that it does not", async () => {
  const folder = await mkdtemp(path.join(tmpdir(), "openstall-empty-"));
  const git = (...options: string[]) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", ...options], { cwd: folder, stdio: "ignore" });
  await cp(SAMPLE, folder, { recursive: true });
  const start = process.cwd();
  vi.spyOn(console, "log").mockImplementation(() => {});
  try {
    process.chdir(folder);
    const before = await readContentFiles(folder);
    await expect(main()).rejects.toThrow(/commit it to Git first/);
    git("init");
    await expect(main()).rejects.toThrow(/commit it to Git first/);
    git("add", "-A");
    git("commit", "-m", "store");
    await writeFile("public/images/mine.webp", "new");
    await expect(main()).rejects.toThrow(/mine\.webp/);
    await rm("public/images/mine.webp");
    expect(await readContentFiles(folder)).toEqual(before);

    await main();
    const { files } = await readContentFiles(folder);
    const content = contentOf(files);
    expect(checkContent(content, [])).toEqual([]);
    for (const [file, text] of Object.entries(files)) expect(normalizeFile(file, text)).toEqual({ text, problems: [] });
    expect([content.products, content.collections, content.reviews, Object.keys(content.pages).sort()]).toEqual([[], [], [], ["home", "privacy", "returns", "shipping", "terms"]]);
    expect(Object.values(files).join("")).not.toMatch(/cookie shop|ginger|chocolate/i);
    expect(await readdir("public/images")).toEqual(["CREDITS.md"]);
    expect(await readFile("public/images/CREDITS.md", "utf8")).toMatch(/source and licence/);
  } finally {
    process.chdir(start);
    await rm(folder, { recursive: true, force: true });
  }
});
