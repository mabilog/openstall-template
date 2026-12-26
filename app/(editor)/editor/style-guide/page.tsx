import { headers } from "next/headers";
import { identify } from "@/builder/auth/require-user";
import { EditorLoader } from "@/builder/editor/editor-loader";
import { NotAllowed, SignIn } from "@/builder/editor/screens/sign-in";

export const dynamic = "force-dynamic";

/** Every colour, font, text style, icon and module of this store, for designers and developers. */
export default async function StyleGuidePage() {
  const visitor = await identify(await headers());
  if (visitor.state === "signed-out") return <SignIn />;
  if (visitor.state === "not-allowed") return <NotAllowed email={visitor.email} />;
  return <EditorLoader screen="styleGuide" />;
}
