import { afterEach, expect, test, vi } from "vitest";

const reached: string[] = [];
vi.mock("./auth", () => ({
  getAuth: () => ({
    handler: (request: Request) => {
      reached.push(new URL(request.url).pathname);
      return new Response("{}");
    },
  }),
}));
import { GET, POST } from "@/app/api/auth/[...all]/route";

afterEach(() => void reached.splice(0));

test("signing in and out reach better-auth, and nothing else does", async () => {
  const at = (path: string) => new Request(`https://store.test/api/auth${path}`, { method: "POST", body: "{}" });
  expect((await POST(at("/sign-in/social"))).status).toBe(200);
  expect((await GET(new Request("https://store.test/api/auth/callback/google?code=1"))).status).toBe(200);
  expect((await POST(at("/sign-out"))).status).toBe(200);
  expect(reached).toHaveLength(3);
  for (const path of ["/update-user", "/update-user/", "//update-user", "/update-session", "/link-social", "/get-access-token", "/delete-user"]) expect((await POST(at(path))).status, path).toBe(404);
  expect(reached).toHaveLength(3);
});
