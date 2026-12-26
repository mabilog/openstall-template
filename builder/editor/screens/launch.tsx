"use client";

import { pagePath } from "@/builder/content/files";
import { useEditorContext } from "../editor-context";
import { useDefinitions, useEditorText } from "../messages/use-editor-text";
import { useFileName } from "../state/content";
import { launchList } from "../state/launch";
import { filesOf, useEditorState } from "../state/store";
import { Dialog } from "./dialog";
import styles from "./screens.module.css";

/** What still has to be replaced or put right before the store opens. */
export function LaunchScreen({ onClose, onOpen }: { onClose: () => void; onOpen: (pageId: string) => void }) {
  const t = useEditorText();
  const { content } = useEditorContext();
  const fileName = useFileName();
  const files = filesOf(useEditorState());
  const list = launchList(content, t, useDefinitions());
  return (
    <Dialog title={t("launch")} onClose={onClose}>
      <p className={styles.note}>{t("launch.intro")}</p>
      {list.length === 0 ? <p role="status">{t("launch.none")}</p> : null}
      <ul className={styles.list}>
        {list.map((item, index) => {
          const text = item.kind === "text" ? t("launch.replace", { place: item.place }) : `${fileName(pagePath(item.pageId), files)}: ${t(`launch.${item.kind}`)}`;
          return (
            <li key={`${index}-${text}`}>
              <span className={styles.grow}>{text}</span>
              {item.pageId ? (
                <button type="button" aria-label={`${t("languages.missing.open")}: ${text}`} onClick={() => onOpen(item.pageId!)}>
                  {t("languages.missing.open")}
                </button>
              ) : null}
            </li>
          );
        })}
      </ul>
    </Dialog>
  );
}
