import "server-only";
import { Octokit } from "octokit";
import { fileKind, isImagePath } from "@/builder/content/files";
import { ApiError } from "./errors";
import type { Build, Version } from "./types";

export type TreeEntry = { path: string; sha: string | null } | { path: string; content: string };
type Tree = { sha: string; files: Map<string, string> };

export const isContent = (path: string) => fileKind(path) !== null || isImagePath(path);

/** The few things we do with a repository, on any branch. */
export class GitHubRepo {
  private readonly target: { owner: string; repo: string };
  private readonly trees = new Map<string, Tree>();
  private readonly texts = new Map<string, string>();

  constructor(private readonly octokit: Octokit, repository: string) {
    const [owner = "", repo = ""] = repository.split("/");
    this.target = { owner, repo };
  }

  /** Turns GitHub's failures into ours. */
  private async ask<T>(request: (git: Octokit["rest"], target: { owner: string; repo: string }) => Promise<T>): Promise<T> {
    try {
      return await request(this.octokit.rest, this.target);
    } catch (error) {
      if (error instanceof ApiError) throw error;
      const { status, message } = error as { status?: number; message: string };
      if (status === 401) throw new ApiError("github-token", "GitHub refused the token. It may have expired");
      if (status === 429 || (status === 403 && /rate limit/i.test(message))) throw new ApiError("too-many", "GitHub asks us to slow down");
      if (status === undefined || status >= 500) throw new ApiError("github-unavailable", `GitHub cannot be reached: ${message}`);
      throw error;
    }
  }

  async headOf(branch: string): Promise<string> {
    const { data } = await this.ask((git, target) => git.git.getRef({ ...target, ref: `heads/${branch}` }));
    return data.object.sha;
  }

  /** All files of a commit, by path. A commit never changes, so it is remembered. */
  async tree(commit: string): Promise<Tree> {
    const known = this.trees.get(commit);
    if (known) return known;
    const { data } = await this.ask((git, target) => git.git.getCommit({ ...target, commit_sha: commit }));
    const { data: tree } = await this.ask((git, target) => git.git.getTree({ ...target, tree_sha: data.tree.sha, recursive: "true" }));
    if (tree.truncated) throw new ApiError("github-unavailable", "The repository has too many files to list");
    const files = new Map(tree.tree.filter(({ type }) => type === "blob").map(({ path, sha }) => [path, sha]));
    const result = { sha: data.tree.sha, files };
    if (this.trees.size > 50) this.trees.clear();
    this.trees.set(commit, result);
    return result;
  }

  async bytes(sha: string): Promise<Buffer> {
    const { data } = await this.ask((git, target) => git.git.getBlob({ ...target, file_sha: sha }));
    return Buffer.from(data.content, "base64");
  }

  async readAll(commit: string): Promise<{ files: Record<string, string>; images: string[] }> {
    const paths = [...(await this.tree(commit)).files].filter(([path]) => isContent(path));
    const texts = await Promise.all(
      paths
        .filter(([path]) => fileKind(path))
        .map(async ([path, sha]) => {
          const text = this.texts.get(sha) ?? (await this.bytes(sha)).toString("utf8");
          if (this.texts.size > 1000) this.texts.clear();
          this.texts.set(sha, text);
          return [path, text] as const;
        }),
    );
    return { files: Object.fromEntries(texts), images: paths.map(([path]) => path).filter(isImagePath) };
  }

  /** Content and photos that differ between two commits, with their Git ID in the second. */
  async contentDiff(from: string, to: string): Promise<{ path: string; sha: string | null }[]> {
    if (from === to) return [];
    const [before, after] = await Promise.all([this.tree(from), this.tree(to)]);
    return [...new Set([...before.files.keys(), ...after.files.keys()])]
      .filter((path) => isContent(path) && before.files.get(path) !== after.files.get(path))
      .sort()
      .map((path) => ({ path, sha: after.files.get(path) ?? null }));
  }

  async putBlob(bytes: Uint8Array): Promise<string> {
    const content = Buffer.from(bytes).toString("base64");
    const { data } = await this.ask((git, target) => git.git.createBlob({ ...target, content, encoding: "base64" }));
    return data.sha;
  }

  /**
   * One commit on top of `parent`. Returns null when the branch moved meanwhile.
   * No author is set: GitHub then uses the token's owner, which Vercel's free plan needs.
   */
  async commit(branch: string, parent: string, entries: TreeEntry[], message: string): Promise<string | null> {
    const base = await this.tree(parent);
    const tree = entries
      .filter((entry) => !("sha" in entry) || entry.sha !== null || base.files.has(entry.path))
      .map((entry) => ({ ...entry, mode: "100644" as const, type: "blob" as const }));
    const { data: created } = await this.ask((git, target) => git.git.createTree({ ...target, base_tree: base.sha, tree }));
    const { data: commit } = await this.ask((git, target) => git.git.createCommit({ ...target, message, tree: created.sha, parents: [parent] }));
    try {
      await this.ask((git, target) => git.git.updateRef({ ...target, ref: `heads/${branch}`, sha: commit.sha, force: false }));
      return commit.sha;
    } catch (error) {
      if ((error as { status?: number }).status === 422) return null;
      throw error;
    }
  }

  async history(branch: string, path: string | null, limit: number): Promise<Version[]> {
    const { data } = await this.ask((git, target) => git.repos.listCommits({ ...target, sha: branch, path: path ?? "content", per_page: limit }));
    return data.map(({ sha, commit }) => ({
      revision: sha,
      date: commit.committer?.date ?? "",
      author: /^Edited-by: (.+)$/m.exec(commit.message)?.[1] ?? commit.author?.name ?? "",
      message: commit.message.split("\n")[0] ?? "",
    }));
  }

  async contains(commit: string, earlier: string): Promise<boolean> {
    if (commit === earlier) return true;
    const { data } = await this.ask((git, target) => git.repos.compareCommitsWithBasehead({ ...target, basehead: `${earlier}...${commit}` }));
    return data.status === "ahead";
  }

  /** How Vercel's deployment of a commit went. "unknown" also when the token may not read it. */
  async build(commit: string): Promise<Build> {
    const states: Record<string, Build> = { success: "done", failure: "failed", error: "failed", inactive: "done", pending: "building", queued: "building", in_progress: "building" };
    try {
      const { data: deployments } = await this.ask((git, target) => git.repos.listDeployments({ ...target, sha: commit, per_page: 1 }));
      if (deployments[0]) {
        const id = Number(deployments[0].id);
        const { data } = await this.ask((git, target) => git.repos.listDeploymentStatuses({ ...target, deployment_id: id, per_page: 1 }));
        return data[0] ? (states[data[0].state] ?? "unknown") : "building";
      }
      const { data } = await this.ask((git, target) => git.repos.getCombinedStatusForRef({ ...target, ref: commit }));
      return data.total_count > 0 ? (states[data.state] ?? "unknown") : "unknown";
    } catch {
      return "unknown";
    }
  }
}
