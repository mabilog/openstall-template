"use client";

import { createAuthClient } from "better-auth/react";
import { useState } from "react";
import { useEditorText } from "../messages/use-editor-text";
import styles from "./screens.module.css";

const client = createAuthClient();

export async function signOut() {
  await client.signOut();
  location.reload();
}

export function SignIn() {
  const t = useEditorText();
  const [hasFailed, setHasFailed] = useState(false);
  const signIn = async () => {
    const { error } = await client.signIn.social({ provider: "google", callbackURL: "/editor", errorCallbackURL: "/editor" });
    setHasFailed(Boolean(error));
  };
  return (
    <main className={styles.card}>
      <h1>{t("signIn.title")}</h1>
      <button type="button" className={styles.primary} onClick={signIn}>
        {t("signIn.google")}
      </button>
      {hasFailed ? <p role="alert">{t("signIn.failed")}</p> : null}
    </main>
  );
}

export function NotAllowed({ email }: { email: string }) {
  const t = useEditorText();
  return (
    <main className={styles.card}>
      <h1>{t("notAllowed.title")}</h1>
      <p>{t("notAllowed.text", { email })}</p>
      <button type="button" className={styles.primary} onClick={signOut}>
        {t("signOut")}
      </button>
    </main>
  );
}
