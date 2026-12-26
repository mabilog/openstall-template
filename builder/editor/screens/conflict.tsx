"use client";

import { useDateText, useEditorText } from "../messages/use-editor-text";
import type { RequestError } from "../state/api";
import { useFileName } from "../state/content";
import { editor, filesOf, useEditorState } from "../state/store";
import { Dialog } from "./dialog";
import styles from "./screens.module.css";

/** Shown after a refused save, or on opening with a draft based on older content. */
export function ConflictScreen({ error, onKeep }: { error?: RequestError; onKeep: () => void }) {
  const t = useEditorText();
  const dateText = useDateText();
  const name = useFileName();
  const files = filesOf(useEditorState());
  return (
    <Dialog title={t("conflict.title")}>
      <p>{t(error ? "conflict.save" : "conflict.old")}</p>
      <ul className={styles.list}>
        {error?.problems.map(({ path, message }) => {
          const [author, date] = message.split("|");
          return (
            <li key={path}>
              <span className={styles.grow}>{name(path, files)}</span>
              {author && date ? <span className={styles.note}>{t("conflict.by", { name: author, date: dateText(date) })}</span> : null}
            </li>
          );
        })}
      </ul>
      <p className={styles.note}>{t("conflict.help")}</p>
      <div className={styles.row}>
        <button
          type="button"
          className={styles.primary}
          onClick={() => {
            // The preview of a revision ignores the draft, so it shows only what is saved.
            window.open("/editor/preview?saved=1", "_blank", "noreferrer");
            onKeep();
          }}
        >
          {t("conflict.keep")}
        </button>
        <button type="button" onClick={() => window.confirm(t("conflict.latestConfirm")) && void editor.loadLatest().then(onKeep)}>
          {t("conflict.latest")}
        </button>
      </div>
    </Dialog>
  );
}
