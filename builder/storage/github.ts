import "server-only";
import { ApiError } from "./errors";
import { GitHubRepo, type TreeEntry } from "./github-repo";
import type { Publisher, Storage } from "./types";

/** A name comes from outside, so it must not be able to add lines to a commit message. */
const oneLine = (text: string) => text.replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, " ").trim();

export const commitMessage = (title: string, editedBy: string, more: string[] = []) =>
  [oneLine(title), "", `Edited-by: ${oneLine(editedBy)}`, ...more].join("\n");

const conflict = (paths: string[]) =>
  new ApiError("content-changed", "Somebody else saved these files", paths.map((path) => ({ path, message: "changed" })));

/** Saves to the content branch, and to no other. */
export function githubStorage(repo: GitHubRepo, branch: string): Storage {
  return {
    head: () => repo.headOf(branch),
    async readAll(revision) {
      const commit = revision ?? (await repo.headOf(branch));
      return { revision: commit, ...(await repo.readAll(commit)) };
    },
    changedSince: async (revision) => (await repo.contentDiff(revision, await repo.headOf(branch))).map(({ path }) => path),
    putImage: async (bytes) => ({ blob: await repo.putBlob(bytes) }),
    async readImage(path, revision) {
      const sha = (await repo.tree(revision ?? (await repo.headOf(branch)))).files.get(path);
      return sha ? repo.bytes(sha) : null;
    },
    async commit({ base, changes, message, editedBy }) {
      const entries = changes.map((change): TreeEntry => {
        if ("content" in change) return change;
        return { path: change.path, sha: "blob" in change ? change.blob : null };
      });
      // If the branch moves while we write, look again once.
      for (let attempt = 0; attempt < 2; attempt++) {
        const head = await repo.headOf(branch);
        const changed = await repo.contentDiff(base, head);
        if (changed.length > 0) throw conflict(changed.map(({ path }) => path));
        try {
          const revision = await repo.commit(branch, head, entries, commitMessage(message, editedBy));
          if (revision) return { revision };
        } catch (error) {
          const hasPhoto = changes.some((change) => "blob" in change);
          if (hasPhoto && (error as { status?: number }).status === 422) throw new ApiError("photo-missing", "GitHub no longer has a photo. Send it again");
          throw error;
        }
      }
      throw conflict([]);
    },
    history: (path, limit) => repo.history(branch, path, limit),
  };
}

/** Copies content to the live branch. Nothing outside content/ and public/images/ is ever taken along. */
export function githubPublisher(repo: GitHubRepo, contentBranch: string, liveBranch: string): Publisher {
  const liveChanged = () => new ApiError("live-changed", "The live site changed since the list was opened");

  async function commit(live: string, entries: TreeEntry[], message: string) {
    if (entries.length === 0) return { revision: live };
    const revision = await repo.commit(liveBranch, live, entries, message);
    if (!revision) throw liveChanged();
    return { revision };
  }

  return {
    async compare() {
      const [saved, live] = await Promise.all([repo.headOf(contentBranch), repo.headOf(liveBranch)]);
      return { saved, live, changed: (await repo.contentDiff(live, saved)).map(({ path }) => path) };
    },
    async publish({ saved, live, message, editedBy }) {
      if ((await repo.headOf(liveBranch)) !== live) throw liveChanged();
      const changed = await repo.contentDiff(saved, await repo.headOf(contentBranch));
      if (changed.length > 0) throw conflict(changed.map(({ path }) => path));
      return commit(live, await repo.contentDiff(live, saved), commitMessage(message, editedBy, [`Published-from: ${saved}`]));
    },
    history: (limit) => repo.history(liveBranch, null, limit),
    readAll: (revision) => repo.readAll(revision),
    async goBack({ to, live, files, keep, editedBy }) {
      if ((await repo.headOf(liveBranch)) !== live) throw liveChanged();
      if (!(await repo.contains(live, to))) throw new ApiError("invalid-request", "That version was never live");
      const entries = (await repo.contentDiff(live, to)).filter(({ path }) => !keep.includes(path)).map((entry): TreeEntry => {
        const text = files[entry.path];
        return text === undefined ? entry : { path: entry.path, content: text };
      });
      return commit(live, entries, commitMessage(`Go back to ${to.slice(0, 7)}`, editedBy));
    },
    build: (revision) => repo.build(revision),
    contains: (later, earlier) => repo.contains(later, earlier),
  };
}
