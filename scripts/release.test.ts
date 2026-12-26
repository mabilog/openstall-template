import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";
import { check, finish, prepare, type Migrate, type Options } from "./release";

let folder: string;
let developer: Options;
const git = (cwd: string, ...args: string[]) =>
  execFileSync("git", ["-c", "user.name=T", "-c", "user.email=t@x.test", ...args], { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null" } }).trim();

const [HOME, TERMS, NEW] = ["content/pages/home.json", "content/pages/terms.json", "content/pages/new.json"];
/** A stand-in for a format change: version 2 files say so. */
const migrate: Migrate = (_path, text) => text.replace("v1", "v2");

/** Commits straight to a branch on the server, as the editor does. */
async function online(branch: string, files: Record<string, string | null>, message: string) {
  const clone = path.join(folder, "online");
  git(clone, "fetch", "-q", "origin");
  git(clone, "checkout", "-q", "-B", branch, `origin/${branch}`);
  for (const [file, text] of Object.entries(files)) {
    if (text === null) await rm(path.join(clone, file));
    else {
      await mkdir(path.dirname(path.join(clone, file)), { recursive: true });
      await writeFile(path.join(clone, file), text);
    }
  }
  git(clone, "add", "-A");
  git(clone, "commit", "-q", "-m", message);
  git(clone, "push", "-q", "origin", branch);
}
const read = (branch: string, file: string) => {
  try {
    git(developer.root, "fetch", "-q", "origin");
    return git(developer.root, "show", `origin/${branch}:${file}`);
  } catch {
    return null;
  }
};
/** What GitHub does when the pull request is merged. */
function merge(branch: string) {
  const clone = path.join(folder, "online");
  git(clone, "fetch", "-q", "origin");
  git(clone, "checkout", "-q", "-B", "main", "origin/main");
  git(clone, "merge", "-q", "--no-ff", "-m", "Merge", `origin/${branch}`);
  return clone;
}

beforeEach(async () => {
  folder = await mkdtemp(path.join(tmpdir(), "openstall-release-"));
  const root = path.join(folder, "developer");
  git(folder, "init", "-q", "--bare", "-b", "main", "server.git");
  git(folder, "clone", "-q", "server.git", "online");
  const clone = path.join(folder, "online");
  await mkdir(path.join(clone, "content/pages"), { recursive: true });
  for (const [file, text] of [[HOME, "v1 home"], [TERMS, "v1 terms"], ["code.ts", "old"]] as const) await writeFile(path.join(clone, file), text);
  git(clone, "checkout", "-q", "-B", "main");
  git(clone, "add", "-A");
  git(clone, "commit", "-q", "-m", "Start");
  git(clone, "push", "-q", "origin", "main", "main:qa");
  git(folder, "clone", "-q", "server.git", "developer");
  for (const [key, value] of [["user.name", "T"], ["user.email", "t@x.test"]]) git(root, "config", key!, value!);
  developer = { root, migrate };
});
afterEach(() => rm(folder, { recursive: true }));

test("a release moves code and formats, and neither publishes nor loses saved content", async () => {
  await online("qa", { [HOME]: "v1 home, saved", [NEW]: "v1 new page" }, "Content: Home, New");
  await online("main", { [TERMS]: "v1 terms, published" }, "Publish: Terms");
  // New code with a format change, migrated on qa in the same commit
  await online("qa", { "code.ts": "new", [HOME]: "v2 home, saved", [NEW]: "v2 new page", [TERMS]: "v2 terms" }, "New format");

  const branch = await prepare(developer);
  expect(check(developer, `origin/${branch}`)).toEqual([]);
  await online("qa", { [HOME]: "v2 home, saved during the release" }, "Content: Home");
  git(merge(branch), "push", "-q", "origin", "main");
  expect([read("main", "code.ts"), read("main", HOME), read("main", TERMS), read("main", NEW)]).toEqual(["new", "v2 home", "v2 terms, published", null]);

  await finish(developer);
  expect([read("qa", "code.ts"), read("qa", HOME), read("qa", NEW), read("qa", TERMS)]).toEqual(["new", "v2 home, saved during the release", "v2 new page", "v2 terms"]);
  expect(read("main", NEW)).toBeNull();
  // main is now part of qa, so the next release starts clean
  expect(git(developer.root, "merge-base", "origin/qa", "origin/main")).toBe(git(developer.root, "rev-parse", "origin/main"));
  const next = await prepare(developer);
  expect(check(developer, `origin/${next}`)).toEqual([]);
});

test("a publish during a release is noticed, and preparing again solves it", async () => {
  await online("qa", { "code.ts": "new" }, "Code");
  const branch = await prepare(developer);
  await online("main", { [HOME]: "v1 home, published late" }, "Publish: Home");
  git(developer.root, "fetch", "-q", "origin");
  expect(check(developer, `origin/${branch}`)).toEqual([HOME]);
  const again = await prepare(developer);
  expect(check(developer, `origin/${again}`)).toEqual([]);
  git(merge(again), "push", "-q", "origin", "main");
  expect(read("main", HOME)).toBe("v2 home, published late");
});

test("the check fails when a pull request changes content by hand", async () => {
  await online("qa", { "code.ts": "new" }, "Code");
  const branch = await prepare(developer);
  await online(branch, { [HOME]: "by hand", [NEW]: "sneaked in" }, "By hand");
  git(developer.root, "fetch", "-q", "origin");
  expect(check(developer, `origin/${branch}`).sort()).toEqual([HOME, NEW].sort());
});

test("a code conflict stops the release and leaves the folder clean", async () => {
  await online("qa", { "code.ts": "one" }, "One");
  await online("main", { "code.ts": "two" }, "Two");
  await expect(prepare(developer)).rejects.toThrow(/code\.ts/);
  expect(git(developer.root, "status", "--porcelain")).toBe("");
  await writeFile(path.join(developer.root, "code.ts"), "not committed");
  await expect(prepare(developer)).rejects.toThrow(/Commit or set aside/);
  expect(await readFile(path.join(developer.root, "code.ts"), "utf8")).toBe("not committed");
});
