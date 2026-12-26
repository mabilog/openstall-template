import "server-only";
import { Octokit } from "octokit";
import { contentRoot } from "@/builder/content/read";
import { ApiError } from "./errors";
import { githubPublisher, githubStorage } from "./github";
import { GitHubRepo } from "./github-repo";
import { localStorage } from "./local";
import type { Publisher, Storage } from "./types";

type Services = { storage: Storage; publisher: Publisher | null };

let services: Services | undefined;

/** Disk on a developer's computer, GitHub everywhere else. The branches come from here, never from a request. */
export function getServices(env: NodeJS.ProcessEnv = process.env): Services {
  if (services) return services;
  if (env.NODE_ENV === "development") return (services = { storage: localStorage(contentRoot()), publisher: null });
  const { GITHUB_TOKEN, GITHUB_REPOSITORY, CONTENT_BRANCH = "qa", LIVE_BRANCH = "main" } = env;
  if (!GITHUB_TOKEN || !GITHUB_REPOSITORY) throw new ApiError("not-set-up", "GITHUB_TOKEN and GITHUB_REPOSITORY are not set");
  const repo = new GitHubRepo(new Octokit({ auth: GITHUB_TOKEN }), GITHUB_REPOSITORY);
  return (services = { storage: githubStorage(repo, CONTENT_BRANCH), publisher: githubPublisher(repo, CONTENT_BRANCH, LIVE_BRANCH) });
}

export type SiteRole = "local" | "qa" | "live";

/** Which of the three environments this is. Without a setting, assume QA, where nothing can be published. */
export function siteRole(env: NodeJS.ProcessEnv = process.env): SiteRole {
  if (env.NODE_ENV === "development") return "local";
  return env.SITE_ROLE === "live" ? "live" : "qa";
}
