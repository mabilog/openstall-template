"use client";

import { useEffect, useState } from "react";
import { pagePath, templateOf } from "@/builder/content/files";
import { localize } from "@/builder/store/store-data";
import { useEditorContext } from "../editor-context";
import { useDateText, useEditorText } from "../messages/use-editor-text";
import { ask, RequestError, type Version } from "../state/api";
import { restoreFiles } from "../state/content";
import { getEditorState } from "../state/store";
import { Dialog, ErrorNote } from "./dialog";
import styles from "./screens.module.css";

export function VersionsScreen({ onClose }: { onClose: () => void }) {
  const t = useEditorText();
  const dateText = useDateText();
  const { pageId, content, store, role, language } = useEditorContext();
  const [file, setFile] = useState(pagePath(pageId));
  const [versions, setVersions] = useState<Version[] | null>(null);
  const [chosen, setChosen] = useState<Version | null>(null);
  const [error, setError] = useState<RequestError | null>(null);
  const isLocal = getEditorState().saved?.site === "local";
  const fail = (reason: unknown) => setError(reason instanceof RequestError ? reason : new RequestError("unknown", ""));

  useEffect(() => {
    let isCurrent = true;
    if (!isLocal) {
      ask<{ versions: Version[] }>(`versions?file=${encodeURIComponent(file)}`).then((answer) => isCurrent && setVersions(answer.versions), fail);
    }
    return () => void (isCurrent = false);
  }, [file, isLocal]);

  const restore = async (only?: string[]) => {
    if (!chosen) return;
    const { draft } = getEditorState();
    if ((only ?? Object.keys(draft)).some((path) => path in draft) && !window.confirm(t("versions.confirm"))) return;
    try {
      const lost = await restoreFiles(chosen.revision, only);
      if (lost.length > 0) window.alert(t("versions.photosMissing", { photos: lost.join(", ") }));
      onClose();
    } catch (reason) {
      fail(reason);
    }
  };

  if (isLocal) {
    return (
      <Dialog title={t("versions")} onClose={onClose}>
        <p>{t("versions.local")}</p>
      </Dialog>
    );
  }
  const shownPage = file === pagePath(pageId) ? pageId : "home";
  return (
    <Dialog title={t("versions")} onClose={onClose} wide>
      <div className={styles.versions}>
        <div className={styles.dialogBody} style={{ padding: 0, alignContent: "start" }}>
          <label className={styles.field}>
            {t("versions.of")}
            <select
              value={file}
              onChange={(event) => {
                setFile(event.currentTarget.value);
                setChosen(null);
                setVersions(null);
              }}
            >
              <option value={pagePath(pageId)}>{templateOf(pageId) ? t(`file.template-${templateOf(pageId) as "product"}`) : localize(store, content.pages[pageId]?.title) || t("untitled")}</option>
              <option value="content/layout.json">{t("file.layout")}</option>
              <option value="content/site.json">{t("file.site")}</option>
              <option value="content/theme.json">{t("file.theme")}</option>
              <option value="content/products.json">{t("file.products")}</option>
            </select>
          </label>
          <ErrorNote error={error} />
          <ul className={styles.list}>
            {versions?.map((version) => (
              <li key={version.revision}>
                <button type="button" aria-pressed={chosen?.revision === version.revision} onClick={() => setChosen(version)}>
                  {t("versions.by", { date: dateText(version.date), name: version.author })}
                </button>
                {version.published ? <span className={styles.tag}>{t("versions.published")}</span> : null}
              </li>
            ))}
          </ul>
          <p className={styles.note}>{t("versions.note")}</p>
        </div>
        {chosen ? (
          <div className={styles.dialogBody} style={{ padding: 0 }}>
            <p className={styles.banner} role="status">
              {t("versions.looking", { date: dateText(chosen.date) })}
            </p>
            <div className={styles.row}>
              <button type="button" className={styles.primary} onClick={() => void restore([file])}>
                {t("versions.restore")}
              </button>
              {role === "developer" ? (
                <button type="button" onClick={() => void restore()}>
                  {t("versions.restoreAll")}
                </button>
              ) : null}
            </div>
            <iframe className={styles.frame} title={t("preview")} src={`/editor/preview?page=${shownPage}&revision=${chosen.revision}&lang=${language}`} />
          </div>
        ) : (
          <p>{t("versions.choose")}</p>
        )}
      </div>
    </Dialog>
  );
}
