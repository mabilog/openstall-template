export type Role = "developer" | "owner";
export type User = { email: string; name: string; role: Role };

const list = (value: string | undefined) => (value ?? "").split(",").map((email) => email.trim().toLowerCase()).filter(Boolean);

/** The person's role, or null when they are on neither list. An empty list means nobody. */
export function roleFor(email: string, env: Record<string, string | undefined>): Role | null {
  const address = email.trim().toLowerCase();
  if (!address) return null;
  if (list(env.EDITOR_DEVELOPERS).includes(address)) return "developer";
  return list(env.EDITOR_OWNERS).includes(address) ? "owner" : null;
}
