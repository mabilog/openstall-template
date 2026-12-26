"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { keepUndo } from "../keep-undo";
import { errorText, useEditorText } from "../messages/use-editor-text";
import type { RequestError } from "../state/api";
import { useFileName } from "../state/content";
import { filesOf, useEditorState } from "../state/store";
import styles from "./screens.module.css";

/** A modal window. The browser keeps focus inside, closes it with Escape and gives focus back. */
export function Dialog({ title, onClose, wide, children }: { title: string; onClose?: () => void; wide?: boolean; children: ReactNode }) {
  const t = useEditorText();
  const ref = useRef<HTMLDialogElement>(null);
  const heading = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    // What is typed in a window is not in the history of the page behind it.
    const release = keepUndo(dialog);
    return () => {
      release();
      dialog?.close();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      data-wide={wide || undefined}
      aria-labelledby={heading}
      onCancel={(event) => {
        // Also arrives from a file picker or another window inside this one.
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        onClose?.();
      }}
    >
      <header className={styles.dialogHead}>
        <h2 id={heading}>{title}</h2>
        {onClose ? (
          <button type="button" onClick={onClose}>
            {t("close")}
          </button>
        ) : null}
      </header>
      <div className={styles.dialogBody}>{children}</div>
    </dialog>
  );
}

export function ErrorNote({ error }: { error: RequestError | null | undefined }) {
  const t = useEditorText();
  const fileName = useFileName();
  const files = filesOf(useEditorState());
  if (!error) return null;
  return (
    <div role="alert" className={styles.error}>
      <p>{errorText(t, error.code)}</p>
      {error.code === "signed-out" ? (
        <a href="/editor" target="_blank" rel="noreferrer">
          {t("signIn.again")}
        </a>
      ) : null}
      {error.problems.length > 0 && error.code !== "content-changed" ? (
        <ul>
          {error.problems.map(({ path, message }, index) => (
            <li key={index}>
              {fileName(path, files)}
              {message ? (
                <>
                  <br />
                  <small>
                    {t("problems")}: <span lang="en">{message}</span>
                  </small>
                </>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
