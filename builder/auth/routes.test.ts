import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { starter } from "@/tests/helpers/content";
import { FakeGitHub } from "@/tests/helpers/fake-github";

const session = vi.hoisted(() => ({ user: null as { email: string; name: string; emailVerified: boolean } | null }));
vi.mock("./auth", () => ({ getSessionUser: async () => session.user, getAuth: () => null }));
const services = vi.hoisted(() => ({ storage: null as unknown, publisher: null as unknown }));
vi.mock("@/builder/storage", async (original) => ({ ...(await original<object>()), getServices: () => services }));

import type { FileStore } from "@/builder/reviews/inbox";
const store = vi.hoisted(() => ({ files: null as unknown }));
vi.mock("@/builder/reviews", async () => {
  const { reviewInbox } = await import("@/builder/reviews/inbox");
  return { getInbox: () => (store.files ? reviewInbox(store.files as FileStore) : null) };
});
import { newReviewId, pack } from "@/builder/reviews/inbox";
import { githubPublisher, githubStorage } from "@/builder/storage/github";

type Handler = (request: Request, context: unknown) => Promise<Response>;
/** Found from the folder, so a new route is covered without touching this file. */
const routes = import.meta.glob<Record<string, Handler>>("/app/api/editor/**/route.ts", { eager: true });
const handlers = Object.entries(routes).flatMap(([file, route]) =>
  ["GET", "POST", "PUT", "PATCH", "DELETE"].filter((method) => route[method]).map((method) => ({ name: `${method} ${file}`, method, handler: route[method]! })),
);
const context = { params: Promise.resolve({ name: "cookies.svg" }) };
const call = (handler: Handler, method = "GET", { query = "", body, headers }: { query?: string; body?: BodyInit; headers?: Record<string, string> } = {}) =>
  handler(new Request(`https://store.test/api/editor/x${query}`, { method, body: method === "GET" ? undefined : (body ?? "{}"), headers }), context);
const route = (path: string, method: string) => routes[`/app/api/editor/${path}/route.ts`]![method]!;

let github: FakeGitHub;
beforeEach(async () => {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("EDITOR_DEVELOPERS", " Dev@x.test ,");
  vi.stubEnv("EDITOR_OWNERS", "owner@x.test,dev@x.test");
  vi.stubEnv("SITE_ROLE", "live");
  github = new FakeGitHub();
  github.push("main", { ...(await starter()).files, "public/images/cookies.svg": "<svg/>" });
  github.branches.qa = github.branches.main!;
  Object.assign(services, { storage: githubStorage(github.repo, "qa"), publisher: githubPublisher(github.repo, "qa", "main") });
  session.user = { email: "owner@x.test", name: "Ana", emailVerified: true };
});
afterEach(() => {
  vi.unstubAllEnvs();
  store.files = null;
});

const codeOf = async (response: Response) => [response.status, (await response.json()).error?.code];

describe.each(handlers)("$name", ({ handler, method }) => {
  test("refuses anyone who is signed out, a stranger or unverified", async () => {
    session.user = null;
    expect(await codeOf(await call(handler, method))).toEqual([401, "signed-out"]);
    for (const user of [{ email: "stranger@x.test", emailVerified: true }, { email: "owner@x.test", emailVerified: false }]) {
      session.user = { name: "S", ...user };
      expect(await codeOf(await call(handler, method))).toEqual([403, "not-allowed"]);
    }
    expect(github.requests).toEqual([]);
  });
  test("lets in people on a list", async () => {
    const response = await call(handler, method);
    expect([401, 403]).not.toContain(response.status);
  });
  test("refuses a removed person although their session is valid, and everybody when the lists are empty", async () => {
    vi.stubEnv("EDITOR_OWNERS", "");
    expect((await call(handler, method)).status).toBe(403);
    vi.stubEnv("EDITOR_DEVELOPERS", undefined);
    session.user = { email: "", name: "", emailVerified: true };
    expect((await call(handler, method)).status).toBe(403);
  });
  if (method !== "GET") {
    test("refuses a request from another site", async () => {
      expect(await codeOf(await call(handler, method, { headers: { origin: "https://evil.test" } }))).toEqual([403, "not-allowed"]);
    });
  }
});

test("someone on both lists is a developer", async () => {
  session.user = { email: "DEV@x.test", name: "Dev", emailVerified: true };
  expect((await (await call(route("content", "GET"))).json()).user).toEqual({ name: "Dev", role: "developer" });
});

test("the local shortcut does not work in production", async () => {
  session.user = null;
  vi.stubEnv("GOOGLE_CLIENT_ID", undefined);
  expect((await call(route("content", "GET"))).status).toBe(401);
});

test("a request cannot name a branch or repository", async () => {
  const base = github.branches.qa!;
  const body = JSON.stringify({ base, changes: [], branch: "main", repository: "other/store" });
  expect(await codeOf(await call(route("save", "POST"), "POST", { body }))).toEqual([400, "invalid-request"]);
  expect(await codeOf(await call(route("content", "GET"), "GET", { query: "?revision=main" }))).toEqual([400, "invalid-request"]);
  expect(await codeOf(await call(route("versions", "GET"), "GET", { query: "?file=package.json" }))).toEqual([422, "invalid-path"]);
});

test("photos: only real JPEG and WebP of a sensible size", async () => {
  const send = async (body: Buffer) => codeOf(await call(route("images", "POST"), "POST", { body: new Uint8Array(body) }));
  const plain = (width: number) => sharp({ create: { width, height: 10, channels: 3, background: "#c96" } });
  expect(await send(Buffer.from("MZ this is a program"))).toEqual([422, "invalid-content"]);
  expect(await send(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>'))).toEqual([422, "invalid-content"]);
  expect(await send(await plain(10).png().toBuffer())).toEqual([422, "invalid-content"]);
  expect(await send(await plain(2401).webp().toBuffer())).toEqual([422, "invalid-content"]);
  expect(await send(Buffer.alloc(5 * 1024 * 1024))).toEqual([413, "too-large"]);
  expect(await send(await plain(2400).webp().toBuffer())).toEqual([200, undefined]);
  expect(await send(await plain(20).jpeg().toBuffer())).toEqual([200, undefined]);
});

test("publishing works on the live site only", async () => {
  for (const role of ["qa", ""]) {
    vi.stubEnv("SITE_ROLE", role);
    expect((await call(route("publish", "GET"))).status).toBe(403);
    expect((await call(route("publish", "POST"), "POST")).status).toBe(403);
  }
});

test("the status says what is saved, and whether the live site runs the last publish", async () => {
  const before = github.branches.main!;
  vi.stubEnv("VERCEL_GIT_COMMIT_SHA", before);
  const status = async () => (await call(route("status", "GET"))).json();
  expect(await status()).toMatchObject({ saved: { revision: before }, live: { changed: [], running: true } });
  github.push("main", { "content/custom.css": "a{}" });
  expect((await status()).live).toMatchObject({ running: false });
  // Newer code on top of the publish still counts as live
  vi.stubEnv("VERCEL_GIT_COMMIT_SHA", github.push("main", { "app/x.ts": "" }));
  expect((await status()).live).toMatchObject({ running: true, changed: ["content/custom.css"] });
});

test("versions show which save was published", async () => {
  const names = ["One", "Two"];
  for (const name of names) github.push("qa", { "content/custom.css": name }, `Content: ${name}`);
  github.push("main", { "content/custom.css": "Two" }, "Publish: Custom CSS");
  github.push("qa", { "content/custom.css": "Three" }, "Content: Three");
  const { versions } = await (await call(route("versions", "GET"), "GET", { query: "?file=content/custom.css" })).json();
  expect(versions.slice(0, 3).map(({ message, published }: { message: string; published: boolean }) => [message, published])).toEqual([["Content: Three", false], ["Content: Two", true], ["Content: One", false]]);
});

test("waiting reviews: read when signed in, and gone from storage once they are on the live site, not before", async () => {
  const written = { productId: "chocolate-chip", rating: 1 as const, name: "Tester", text: "Written for a test.", language: "en" as const, createdAt: "2026-12-24" };
  const ids = [1, 2, 3].map((day) => newReviewId(new Date(`2026-12-0${day}T10:00:00Z`)));
  const waiting = new Map(ids.map((id) => [`${id}.zip`, pack({ id, ...written }, [new Uint8Array([1, 2])])]));
  const files: FileStore = { names: async () => [...waiting.keys()], read: async (name) => waiting.get(name) ?? null, write: async () => {}, remove: async (name) => void waiting.delete(name) };
  store.files = files;
  const file = (...published: string[]) => ({ "content/reviews.json": JSON.stringify({ schemaVersion: 1, reviews: published.map((id) => ({ id, ...written, photos: [] })) }) });
  github.push("main", file(ids[0]!));
  github.push("qa", file(ids[0]!, ids[1]!));
  const list = await call(route("reviews", "GET"));
  expect(list.headers.get("cache-control")).toBe("private, no-store");
  expect((await list.json()).waiting.map(({ id }: { id: string }) => id)).toEqual([ids[1], ids[2]]);
  expect([...waiting.keys()]).toEqual([`${ids[1]}.zip`, `${ids[2]}.zip`]);

  const one = (method: string, id: string) => route("reviews/[id]", method)(new Request("https://store.test/api/editor/reviews/x", { method }), { params: Promise.resolve({ id }) });
  const read = await one("GET", ids[2]!);
  expect(read.headers.get("cache-control")).toBe("private, no-store");
  expect(await read.json()).toEqual({ review: { id: ids[2], ...written }, photos: ["AQI="] });
  session.user = null;
  expect((await one("GET", ids[2]!)).status).toBe(401);
  expect((await one("DELETE", ids[2]!)).status).toBe(401);
  session.user = { email: "owner@x.test", name: "Ana", emailVerified: true };
  const before = { ...github.branches };
  expect((await one("DELETE", ids[2]!)).status).toBe(200);
  expect((await one("GET", ids[2]!)).status).toBe(404);
  expect(github.branches).toEqual(before);
});
