import "server-only";
import { ApiError } from "@/builder/storage/errors";
import { getSessionUser } from "./auth";
import { roleFor, type User } from "./users";

export type Visitor = { state: "allowed"; user: User } | { state: "signed-out" } | { state: "not-allowed"; email: string };

/** Who is asking, with the allowed list read again every time. */
export async function identify(headers: Headers): Promise<Visitor> {
  if (process.env.NODE_ENV === "development" && !process.env.GOOGLE_CLIENT_ID) {
    return { state: "allowed", user: { email: "", name: "Local developer", role: process.env.LOCAL_ROLE === "owner" ? "owner" : "developer" } };
  }
  const person = await getSessionUser(headers);
  if (!person) return { state: "signed-out" };
  const role = person.emailVerified ? roleFor(person.email, process.env) : null;
  return role ? { state: "allowed", user: { email: person.email, name: person.name, role } } : { state: "not-allowed", email: person.email };
}

export async function requireUser(headers: Headers): Promise<User> {
  const visitor = await identify(headers);
  if (visitor.state === "signed-out") throw new ApiError("signed-out", "Sign in first");
  if (visitor.state === "not-allowed") throw new ApiError("not-allowed", "This address is not on the list");
  return visitor.user;
}
