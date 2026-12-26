"use client";

import { listChanges, type Change } from "@/builder/content/edit";
import { restoreProduct } from "@/builder/content/edit-products";
import { useEditorText } from "../messages/use-editor-text";
import { useFileName } from "../state/content";
import { changeProducts, forgetTyping, savedProducts } from "../state/shop";
import { editor, filesOf, useEditorState } from "../state/store";
import { Dialog } from "./dialog";
import styles from "./screens.module.css";

/** What Save would send, with a way to drop each part. */
export function ChangesScreen({ onClose }: { onClose: () => void }) {
  const t = useEditorText();
  const name = useFileName();
  const state = useEditorState();
  const changes = listChanges(state.saved?.files ?? {}, filesOf(state), name);
  // One product, and not the changes to the others in the same file.
  const discard = ({ path, id }: Change) => {
    if (!id) return editor.discard(path);
    forgetTyping({ id });
    changeProducts((now) => restoreProduct(savedProducts(), now, id));
  };
  return (
    <Dialog title={t("changes.title")} onClose={onClose}>
      {changes.length === 0 ? <p>{t("changes.empty")}</p> : null}
      <ul className={styles.list}>
        {changes.map((change) => (
          <li key={`${change.path}${change.id ?? ""}`}>
            <span className={styles.tag}>{t(`changes.${change.kind}`)}</span>
            <span className={styles.grow}>{change.name}</span>
            <button type="button" aria-label={`${t("discard")} ${change.name}`} onClick={() => window.confirm(t("discard.confirm", { name: change.name })) && discard(change)}>
              {t("discard")}
            </button>
          </li>
        ))}
      </ul>
      <div className={styles.row}>
        <button
          type="button"
          className={styles.primary}
          disabled={changes.length === 0}
          onClick={() => {
            void editor.save();
            onClose();
          }}
        >
          {t("save")}
        </button>
        <button type="button" disabled={changes.length === 0} onClick={() => window.confirm(t("discardAll.confirm")) && editor.discard()}>
          {t("discardAll")}
        </button>
      </div>
    </Dialog>
  );
}
