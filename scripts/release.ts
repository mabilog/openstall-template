import { execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileKind } from "@/builder/content/files";
import { normalizeFile } from "@/builder/content/parse";

/** Moves code from qa to main without moving content. See docs/releasing.md. */

export type Migrate = (path: string, text: string) => string;
export type Options = { root: string; migrate?: Migrate; remote?: string; qa?: string; live?: string };

const CONTENT = ["content", "public/images"];

const toNewest: Migrate = (file, text) => {
  const { text: result, problems } = normalizeFile(file, text);
  if (problems.length > 0) throw new Error(problems.map(({ message }) => `${file}: ${message}`).join("\n"));
  return result;
};

function gitIn(root: string) {
  const run = (args: string[]) => execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 1 << 28 });
  return {
    run: (...args: string[]) => run(args).trim(),
    show: (commit: string, file: string) => run(["show", `${commit}:${file}`]),
    /** Git IDs by path, for everything under the content folders. */
    list: (commit: string) =>
      new Map(
        run(["ls-tree", "-r", "-z", commit, "--", ...CONTENT])
          .split("\0")
          .filter(Boolean)
          .map((line) => [line.slice(line.indexOf("\t") + 1), line.split(/\s/)[2]!]),
      ),
  };
}
type Git = ReturnType<typeof gitIn>;

function requireClean(git: Git) {
  if (git.run("status", "--porcelain")) throw new Error("Commit or set aside your changes first.");
}

/** Starts a merge that keeps our branch's code, and leaves the content for the caller to set. */
function mergeCode(git: Git, other: string) {
  try {
    git.run("merge", "--no-ff", "--no-commit", other);
  } catch {
    const conflicts = git.run("diff", "--name-only", "--diff-filter=U").split("\n").filter(Boolean);
    const inCode = conflicts.filter((file) => !CONTENT.some((folder) => file.startsWith(`${folder}/`)));
    if (conflicts.length === 0 || inCode.length > 0) {
      git.run("merge", "--abort");
      throw new Error(`The code conflicts with ${other}. Merge it by hand on qa first:\n${inCode.join("\n")}`);
    }
  }
}

function setContent(git: Git, commit: string) {
  git.run("rm", "-r", "-f", "-q", "--ignore-unmatch", "--", ...CONTENT);
  for (const folder of CONTENT) {
    if ([...git.list(commit).keys()].some((file) => file.startsWith(`${folder}/`))) git.run("checkout", commit, "--", folder);
  }
}

function commitMerge(git: Git, message: string) {
  // Nothing to merge and nothing changed: keep the history as it is.
  const isMerging = (() => {
    try {
      return Boolean(git.run("rev-parse", "-q", "--verify", "MERGE_HEAD"));
    } catch {
      return false;
    }
  })();
  if (isMerging || git.run("status", "--porcelain")) git.run("commit", "-q", "-m", message);
}

/** Makes a release branch: qa's code with main's content, brought to the newest format. */
export async function prepare({ root, migrate = toNewest, remote = "origin", qa = "qa", live = "main" }: Options): Promise<string> {
  const git = gitIn(root);
  requireClean(git);
  git.run("fetch", "-q", remote, qa, live);
  const [from, content] = [`${remote}/${qa}`, `${remote}/${live}`];
  const branch = `release-${git.run("rev-parse", "--short", from)}-${git.run("rev-parse", "--short", content)}`;
  git.run("checkout", "-q", "-B", branch, "--no-track", from);
  mergeCode(git, content);
  setContent(git, content);
  for (const file of git.list(content).keys()) {
    if (!fileKind(file)) continue;
    await mkdir(path.dirname(path.join(root, file)), { recursive: true });
    await writeFile(path.join(root, file), migrate(file, git.show(content, file)));
  }
  git.run("add", "-A", "--", ...CONTENT.filter((folder) => [...git.list(content).keys()].some((file) => file.startsWith(folder))));
  commitMerge(git, `Release ${git.run("rev-parse", "--short", from)}`);
  git.run("push", "-q", "--force-with-lease", "-u", remote, branch);
  return branch;
}

/** Problems in a release: any content that is not main's own, in the newest format. */
export function check({ root, migrate = toNewest, remote = "origin", live = "main" }: Options, commit = "HEAD"): string[] {
  const git = gitIn(root);
  const [theirs, ours] = [git.list(`${remote}/${live}`), git.list(commit)];
  return [...new Set([...theirs.keys(), ...ours.keys()])].filter((file) => {
    if (theirs.get(file) === ours.get(file)) return false;
    if (!theirs.has(file) || !ours.has(file) || !fileKind(file)) return true;
    return git.show(commit, file) !== migrate(file, git.show(`${remote}/${live}`, file));
  });
}

/** Brings main back into qa after a release, keeping qa's own content. */
export async function finish({ root, remote = "origin", qa = "qa", live = "main" }: Options): Promise<void> {
  const git = gitIn(root);
  requireClean(git);
  git.run("fetch", "-q", remote, qa, live);
  git.run("checkout", "-q", "-B", qa, `${remote}/${qa}`);
  mergeCode(git, `${remote}/${live}`);
  setContent(git, `${remote}/${qa}`);
  commitMerge(git, `Bring ${live} back into ${qa}`);
  // Refused when somebody saved meanwhile. Run it again then; nothing is ever forced.
  git.run("push", "-q", remote, qa);
}
