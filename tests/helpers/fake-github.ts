import { createHash } from "node:crypto";
import { Octokit } from "octokit";
import { GitHubRepo } from "@/builder/storage/github-repo";

type Commit = { tree: Map<string, string>; parents: string[]; message: string; date: string };

const sha = (value: string | Buffer) => createHash("sha1").update(value).digest("hex");

/** A repository in memory that answers the real GitHub client's requests. */
export class FakeGitHub {
  blobs = new Map<string, Buffer>();
  trees = new Map<string, Map<string, string>>();
  commits = new Map<string, Commit>();
  branches: Record<string, string> = {};
  builds = new Map<string, string>();
  requests: string[] = [];
  /** Runs once, just before the next branch move. */
  beforeMove: (() => void) | null = null;
  /** When set, every request fails with this. */
  failure: { status: number; message: string } | null = null;
  /** When set, only so many photos are taken in any minute, as GitHub does. */
  photosPerMinute = Infinity;
  private photoTimes: number[] = [];
  private clock = Date.parse("2026-12-01T00:00:00Z");

  readonly repo = new GitHubRepo(
    new Octokit({ auth: "x", retry: { enabled: false }, throttle: { enabled: false }, log: { debug() {}, info() {}, warn() {}, error() {} }, request: { fetch: (url: string, init: RequestInit) => this.answer(url, init) } }),
    "someone/store",
  );

  blob(content: string | Buffer): string {
    const bytes = Buffer.from(content);
    const id = sha(Buffer.concat([Buffer.from("blob "), bytes]));
    this.blobs.set(id, bytes);
    return id;
  }

  /** Commits directly, as a developer pushing would. null deletes. */
  push(branch: string, files: Record<string, string | Buffer | null>, message = "Code"): string {
    const parent = this.branches[branch];
    const tree = new Map(parent ? this.commits.get(parent)!.tree : []);
    for (const [path, content] of Object.entries(files)) {
      if (content === null) tree.delete(path);
      else tree.set(path, this.blob(content));
    }
    return (this.branches[branch] = this.commit(tree, parent ? [parent] : [], message));
  }

  files(branch: string): Record<string, string> {
    return Object.fromEntries([...this.commits.get(this.branches[branch]!)!.tree].map(([path, id]) => [path, this.blobs.get(id)!.toString()]));
  }

  private commit(tree: Map<string, string>, parents: string[], message: string): string {
    this.clock += 60_000;
    const date = new Date(this.clock).toISOString();
    const id = sha(JSON.stringify([[...tree], parents, message, date]));
    this.commits.set(id, { tree, parents, message, date });
    this.trees.set(sha(id), tree);
    return id;
  }

  private log(from: string): string[] {
    const { parents } = this.commits.get(from)!;
    return [from, ...parents.flatMap((parent) => this.log(parent))];
  }

  private async answer(url: string, init: RequestInit): Promise<Response> {
    const { pathname, searchParams } = new URL(url);
    const path = decodeURIComponent(pathname.replace("/repos/someone/store/", ""));
    const method = init.method ?? "GET";
    this.requests.push(`${method} ${path}`);
    if (this.failure) return Response.json({ message: this.failure.message }, { status: this.failure.status });
    const body = init.body ? JSON.parse(String(init.body)) : {};
    const missing = () => Response.json({ message: "Not Found" }, { status: 404 });
    const refused = (message: string) => Response.json({ message }, { status: 422 });
    const last = path.split("/").pop()!;

    if (method === "GET" && path.startsWith("git/ref/heads/")) return this.branches[last] ? Response.json({ object: { sha: this.branches[last] } }) : missing();
    if (method === "GET" && path.startsWith("git/commits/")) return this.commits.has(last) ? Response.json({ sha: last, tree: { sha: sha(last) } }) : missing();
    if (method === "GET" && path.startsWith("git/trees/")) {
      const tree = this.trees.get(last);
      return tree ? Response.json({ truncated: false, tree: [...tree].map(([name, id]) => ({ path: name, sha: id, type: "blob" })) }) : missing();
    }
    if (method === "GET" && path.startsWith("git/blobs/")) return this.blobs.has(last) ? Response.json({ content: this.blobs.get(last)!.toString("base64") }) : missing();
    if (method === "POST" && path === "git/blobs") {
      this.photoTimes = this.photoTimes.filter((time) => time > Date.now() - 60_000);
      if (this.photoTimes.length >= this.photosPerMinute) return Response.json({ message: "You have exceeded a secondary rate limit" }, { status: 403 });
      this.photoTimes.push(Date.now());
    }
    if (method === "POST" && path === "git/blobs") return Response.json({ sha: this.blob(Buffer.from(body.content, "base64")) }, { status: 201 });
    if (method === "POST" && path === "git/trees") {
      if (!body.base_tree) return refused("The test refuses a tree without a base");
      const tree = new Map(this.trees.get(body.base_tree));
      for (const entry of body.tree as { path: string; sha?: string | null; content?: string }[]) {
        if (entry.sha === null) {
          if (!tree.delete(entry.path)) return refused("GitRPC::BadObjectState");
        } else if (entry.sha !== undefined) {
          if (!this.blobs.has(entry.sha)) return refused("tree.sha is not a valid blob");
          tree.set(entry.path, entry.sha);
        } else tree.set(entry.path, this.blob(entry.content!));
      }
      const id = sha(JSON.stringify([...tree]));
      this.trees.set(id, tree);
      return Response.json({ sha: id }, { status: 201 });
    }
    if (method === "POST" && path === "git/commits") {
      if (body.author) return refused("The test refuses an author");
      return Response.json({ sha: this.commit(this.trees.get(body.tree)!, body.parents, body.message) }, { status: 201 });
    }
    if (method === "PATCH" && path.startsWith("git/refs/heads/")) {
      const move = this.beforeMove;
      this.beforeMove = null;
      move?.();
      if (body.force || !this.log(body.sha).includes(this.branches[last]!)) return refused("Update is not a fast forward");
      this.branches[last] = body.sha;
      return Response.json({ object: { sha: body.sha } });
    }
    if (method === "GET" && path === "commits") {
      const folder = searchParams.get("path")!;
      const under = (commit: Commit | undefined) => JSON.stringify([...(commit?.tree ?? [])].filter(([name]) => name === folder || name.startsWith(`${folder}/`)).sort());
      const commits = this.log(this.branches[searchParams.get("sha")!]!).filter((id) => {
        const commit = this.commits.get(id)!;
        return under(commit) !== under(this.commits.get(commit.parents[0] ?? ""));
      });
      return Response.json(
        commits.slice(0, Number(searchParams.get("per_page"))).map((id) => {
          const { message, date } = this.commits.get(id)!;
          return { sha: id, commit: { message, author: { name: "Token owner" }, committer: { date } } };
        }),
      );
    }
    if (method === "GET" && path.startsWith("compare/")) {
      const [base, head] = last.split("...") as [string, string];
      return Response.json({ status: this.log(head).includes(base) ? "ahead" : "behind" });
    }
    if (method === "GET" && path === "deployments") return Response.json(this.builds.has(searchParams.get("sha")!) ? [{ id: [...this.builds.keys()].indexOf(searchParams.get("sha")!) + 1 }] : []);
    if (method === "GET" && /^deployments\/\d+\/statuses$/.test(path)) {
      const state = [...this.builds.values()][Number(path.split("/")[1]) - 1]!;
      return Response.json(state === "none" ? [] : [{ state }]);
    }
    if (method === "GET" && /^commits\/.+\/status$/.test(path)) return Response.json({ total_count: 0, state: "pending" });
    return missing();
  }
}
