import { getAuth } from "@/builder/auth/auth";

/** better-auth has more, such as changing your own name, which would let somebody sign a save as another person. */
const USED = ["/sign-in/social", "/callback/google", "/get-session", "/sign-out", "/error"];

const handle = (request: Request) => {
  const path = new URL(request.url).pathname.replace(/^\/api\/auth/, "");
  return (USED.includes(path) && getAuth()?.handler(request)) || new Response(null, { status: 404 });
};

export { handle as GET, handle as POST };
