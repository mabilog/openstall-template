import "server-only";

export type ErrorCode =
  | "signed-out" | "not-allowed" | "locked" | "content-changed" | "live-changed" | "release-in-progress" | "too-large" | "invalid-content"
  | "invalid-path" | "invalid-request" | "photo-missing" | "not-live-yet" | "build-failed" | "too-many" | "github-unavailable" | "github-token" | "not-set-up" | "not-found" | "reviews-full" | "reviews-closed";

const STATUS: Record<ErrorCode, number> = {
  "invalid-request": 400, "signed-out": 401, "not-allowed": 403, locked: 403, "not-found": 404, "content-changed": 409, "live-changed": 409,
  "release-in-progress": 409, "too-large": 413, "invalid-content": 422, "invalid-path": 422, "photo-missing": 422, "not-live-yet": 422,
  "build-failed": 422, "too-many": 429, "github-unavailable": 502, "github-token": 502, "not-set-up": 503, "reviews-full": 503, "reviews-closed": 503,
};

/** An answer the editor understands: a fixed code to translate, and a message for developers. */
export class ApiError extends Error {
  constructor(readonly code: ErrorCode, message: string, readonly problems?: { path: string; message: string }[]) {
    super(message);
  }
  toResponse(): Response {
    const { code, message, problems } = this;
    return Response.json({ error: { code, message, ...(problems && { problems: problems.map(({ path, message }) => ({ path, message })) }) } }, { status: STATUS[code] });
  }
}
