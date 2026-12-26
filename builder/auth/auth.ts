import "server-only";
import { betterAuth } from "better-auth";

const WEEK = 60 * 60 * 24 * 7;

function create() {
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, BETTER_AUTH_SECRET, BETTER_AUTH_URL } = process.env;
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !BETTER_AUTH_SECRET || !BETTER_AUTH_URL) return null;
  // No database: the session lives in an encrypted cookie, so the allowed list is checked on every request instead.
  return betterAuth({
    baseURL: BETTER_AUTH_URL,
    secret: BETTER_AUTH_SECRET,
    telemetry: { enabled: false },
    socialProviders: { google: { clientId: GOOGLE_CLIENT_ID, clientSecret: GOOGLE_CLIENT_SECRET, prompt: "select_account" } },
    session: { expiresIn: WEEK, cookieCache: { enabled: true, maxAge: WEEK, strategy: "jwe", refreshCache: true } },
    account: { storeStateStrategy: "cookie", storeAccountCookie: true },
  });
}

let auth: ReturnType<typeof create> | undefined;

/** Null when the sign-in settings are missing. */
export const getAuth = () => (auth === undefined ? (auth = create()) : auth);

export async function getSessionUser(headers: Headers): Promise<{ email: string; name: string; emailVerified: boolean } | null> {
  const session = await getAuth()?.api.getSession({ headers });
  return session?.user ?? null;
}
