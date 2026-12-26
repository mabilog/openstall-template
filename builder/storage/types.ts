import "server-only";
import type { FileChange } from "@/builder/content/prepare-save";

export type Version = { revision: string; date: string; author: string; message: string };

export interface Storage {
  /** The revision the content is at: a commit on GitHub, a content hash on disk. */
  head(): Promise<string>;
  /** Every content file at a revision. */
  readAll(revision?: string): Promise<{ revision: string; files: Record<string, string>; images: string[] }>;
  /** Content and image paths that differ from now. null: changed, but this storage cannot say which. */
  changedSince(revision: string): Promise<string[] | null>;
  putImage(bytes: Uint8Array): Promise<{ blob: string }>;
  /** A saved photo, or null when there is none by that path. */
  readImage(path: string, revision?: string): Promise<Uint8Array | null>;
  /** Writes all changes or none. */
  commit(input: { base: string; changes: FileChange[]; message: string; editedBy: string }): Promise<{ revision: string }>;
  /** Newest first. Empty on disk. */
  history(path: string | null, limit: number): Promise<Version[]>;
}

export type Build = "building" | "done" | "failed" | "unknown";

/** Only on GitHub. */
export interface Publisher {
  /** Saved content compared with the live site. */
  compare(): Promise<{ saved: string; live: string; changed: string[] }>;
  /** Copies all content at "saved" to the live branch, if the live branch is still at "live". */
  publish(input: { saved: string; live: string; message: string; editedBy: string }): Promise<{ revision: string }>;
  /** Commits that changed the live content, newest first. */
  history(limit: number): Promise<Version[]>;
  /** Content of an earlier publish, for checking before going back. */
  readAll(revision: string): Promise<{ files: Record<string, string>; images: string[] }>;
  /** Puts the live content back to an earlier publish, with `files` as its text. Saved content stays as it is. */
  goBack(input: { to: string; live: string; files: Record<string, string>; /** Paths that stay as they are now. */ keep: string[]; editedBy: string }): Promise<{ revision: string }>;
  build(revision: string): Promise<Build>;
  /** Whether a commit already holds an earlier one. */
  contains(commit: string, earlier: string): Promise<boolean>;
}
