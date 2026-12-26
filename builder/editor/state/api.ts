import type { FileChange } from "@/builder/content/prepare-save";

/** Types of the answers from /api/editor, and one function that asks. */

export type Version = { revision: string; date: string; author: string; message: string; published?: boolean };
export type ContentAnswer = {
  revision: string;
  files: Record<string, string>;
  images: string[];
  user: { name: string; role: "developer" | "owner" };
  site: "local" | "qa" | "live";
};
type Build = "building" | "done" | "failed" | "unknown";
export type StatusAnswer = {
  saved: { revision: string; build: Build };
  live: { revision: string; changed: string[]; build: Build; running: boolean | null; publishedAt: string | null } | null;
};
export type PublishAnswer = { saved: string; live: string; changed: { path: string; author: string }[]; history: Version[] };
export type SaveRequest = { base: string; changes: FileChange[] };

export class RequestError extends Error {
  constructor(readonly code: string, message: string, readonly problems: { path: string; message: string }[] = []) {
    super(message);
  }
}

export async function request(address: string, init?: RequestInit): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(address, init);
  } catch {
    throw new RequestError("offline", "No connection");
  }
  if (response.ok) return response;
  const body = (await response.json().catch(() => null)) as { error?: { code: string; message: string; problems?: { path: string; message: string }[] } } | null;
  throw new RequestError(body?.error?.code ?? "unknown", body?.error?.message ?? response.statusText, body?.error?.problems);
}

export const ask = async <Answer>(path: string, init?: RequestInit): Promise<Answer> => (await (await request(`/api/editor/${path}`, init)).json().catch(() => null)) as Answer;

export const send = <Answer>(path: string, body: unknown) => ask<Answer>(path, { method: "POST", body: JSON.stringify(body) });

export const photoUrl = (image: string, revision?: string) =>
  `/api/editor/images/${image.split("/").pop()}${revision ? `?revision=${revision}` : ""}`;
