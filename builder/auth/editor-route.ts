import "server-only";
import { ApiError } from "@/builder/storage/errors";
import { requireUser } from "./require-user";
import type { User } from "./users";

/** Browsers say which site a page is from when it sends something. */
export const isFromElsewhere = (request: Request) => {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? new URL(request.url).host;
  return !URL.canParse(origin) || new URL(origin).host !== host;
};

/** Wraps every route under /api/editor: checks the person first, and gives all errors one shape. */
export function editorRoute<Context>(handler: (request: Request, user: User, context: Context) => Promise<Response>) {
  return async (request: Request, context: Context): Promise<Response> => {
    try {
      const user = await requireUser(request.headers);
      if (request.method !== "GET" && isFromElsewhere(request)) throw new ApiError("not-allowed", "The request came from another site");
      const response = await handler(request, user, context);
      if (!response.headers.has("cache-control")) response.headers.set("cache-control", "private, no-store");
      return response;
    } catch (error) {
      if (error instanceof ApiError) return error.toResponse();
      console.error(error);
      return new ApiError("github-unavailable", "Something unexpected went wrong").toResponse();
    }
  };
}

export const MAX_BODY = 4 * 1024 * 1024;

/** The request's body, refusing one over 4 MB. */
export async function readBody(request: Request): Promise<Uint8Array> {
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY) throw new ApiError("too-large", "At most 4 MB");
  const body = new Uint8Array(await request.arrayBuffer());
  if (body.byteLength > MAX_BODY) throw new ApiError("too-large", "At most 4 MB");
  return body;
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return JSON.parse(new TextDecoder().decode(await readBody(request)));
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError("invalid-request", "The body is not JSON");
  }
}

/** A commit or content hash taken from a request. */
export function revisionFrom(value: string | null): string | undefined {
  if (value === null) return undefined;
  if (!/^[0-9a-f]{40,64}$/.test(value)) throw new ApiError("invalid-request", "That is not a revision");
  return value;
}
