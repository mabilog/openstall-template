"use client";

import { useCallback, useEffect, useState } from "react";
import { listChanges, type Change } from "@/builder/content/edit";
import { fileKind } from "@/builder/content/files";
import { useEditorContext } from "../editor-context";
import { useDateText, useEditorText } from "../messages/use-editor-text";
import { ask, RequestError, send, type ContentAnswer, type PublishAnswer } from "../state/api";
import { restoreFiles, useFileName } from "../state/content";
import { pageIdOf } from "../state/redirects";
import { editor, useEditorState } from "../state/store";
import { Dialog, ErrorNote } from "./dialog";
import styles from "./screens.module.css";

export function PublishScreen({ onClose, onPublished }: { onClose: () => void; onPublished: () => void }) {
  const t = useEditorText();
  const dateText = useDateText();
  const name = useFileName();
  const { language } = useEditorContext();
  const state = useEditorState();
  const [answer, setAnswer] = useState<PublishAnswer | null>(null);
  const [changes, setChanges] = useState<Change[]>([]);
  const [compared, setCompared] = useState<string | null>(null);
  const [error, setError] = useState<RequestError | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [mayLeaveOut, setMayLeaveOut] = useState(false);
  const hasUnsaved = Object.keys(state.draft).length > 0;
  const fail = (reason: unknown) => setError(reason instanceof RequestError ? reason : new RequestError("unknown", ""));

  const load = useCallback(async () => {
    const next = await ask<PublishAnswer>("publish");
    const [live, saved] = await Promise.all([next.live, next.saved].map((revision) => ask<ContentAnswer>(`content?revision=${revision}`)));
    const photos = next.changed.filter(({ path }) => !fileKind(path)).map(({ path }): Change => ({
      path, name: name(path, {}), kind: !live!.images.includes(path) ? "added" : "removed",
    }));
    setChanges([...listChanges(live!.files, saved!.files, name), ...photos]);
    setAnswer(next);
    return next;
    // `name` only reads fixed text
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- loads from the server on opening
  useEffect(() => void load().catch(fail), [load]);

  const run = async (action: () => Promise<unknown>) => {
    setIsBusy(true);
    setError(null);
    try {
      await action();
      onPublished();
      onClose();
    } catch (reason) {
      fail(reason);
      if (reason instanceof RequestError && ["content-changed", "live-changed"].includes(reason.code)) await load().catch(fail);
    } finally {
      setIsBusy(false);
    }
  };
  const publish = ({ saved, live }: PublishAnswer) => send("publish", { saved, live });
  const saveFirst = () =>
    run(async () => {
      // A failed save is explained in the top bar and keeps the draft.
      if (!(await editor.save())) throw new RequestError("unknown", "");
      await publish(await load());
    });
  const goBack = (to: string, date: string) => {
    if (answer && window.confirm(t("publish.backConfirm", { date: dateText(date) }))) void run(() => send("publish", { to, live: answer.live }));
  };
  const drop = () => {
    if (!answer || !window.confirm(t("publish.dropConfirm"))) return;
    void restoreFiles(answer.live).then(onClose, fail);
  };
  const date = (value: string) => dateText(value);
  const isPublishable = answer && changes.length > 0 && !isBusy;
  const earlier = answer?.history.slice(1, 11) ?? [];

  return (
    <Dialog title={t("publish.title")} onClose={onClose} wide={compared !== null}>
      <ErrorNote error={error} />
      {!answer ? (error ? null : <p>{t("loading")}</p>) : changes.length === 0 ? <p>{t("publish.nothing")}</p> : null}
      <ul className={styles.list}>
        {changes.map((change) => {
          const author = answer?.changed.find(({ path }) => path === change.path)?.author;
          const page = pageIdOf(change.path) ?? (fileKind(change.path) ? "home" : null);
          return (
            <li key={`${change.path}${change.id ?? ""}`}>
              <span className={styles.tag}>{t(`changes.${change.kind}`)}</span>
              <span className={styles.grow}>{change.name}</span>
              {author ? <span className={styles.note}>{t("publish.by", { name: author })}</span> : null}
              {page ? (
                <button type="button" aria-expanded={compared === page} aria-label={`${t("publish.compare")} ${change.name}`} onClick={() => setCompared(compared === page ? null : page)}>
                  {t("publish.compare")}
                </button>
              ) : null}
            </li>
          );
        })}
      </ul>
      {changes.some(({ path, kind }) => kind === "removed" && fileKind(path) === "page") ? <p className={styles.banner}>{t("publish.removed")}</p> : null}
      {answer && compared ? (
        <div className={styles.columns}>
          {([["publish.liveNow", answer.live], ["publish.after", answer.saved]] as const).map(([label, revision]) => (
            <div key={label}>
              <h3>{t(label)}</h3>
              <iframe className={styles.frame} title={t(label)} src={`/editor/preview?page=${compared}&revision=${revision}&lang=${language}`} />
            </div>
          ))}
        </div>
      ) : null}
      {changes.length > 0 || hasUnsaved ? <p className={styles.note}>{t("publish.wait")}</p> : null}
      {hasUnsaved && !mayLeaveOut ? (
        <div className={styles.banner}>
          <p>{t("publish.unsaved")}</p>
          <div className={styles.row}>
            <button type="button" className={styles.primary} disabled={!answer || isBusy} onClick={() => void saveFirst()}>
              {t("publish.saveFirst")}
            </button>
            <button type="button" disabled={!isPublishable} onClick={() => setMayLeaveOut(true)}>
              {t("publish.without")}
            </button>
          </div>
        </div>
      ) : (
        <button type="button" className={styles.primary} disabled={!isPublishable} onClick={() => answer && void run(() => publish(answer))}>
          {t("publish.now")}
        </button>
      )}
      {changes.length > 0 ? (
        <button type="button" disabled={isBusy} onClick={drop}>
          {t("publish.drop")}
        </button>
      ) : null}
      {earlier[0] ? (
        <>
          <button type="button" disabled={isBusy} onClick={() => goBack(earlier[0]!.revision, earlier[0]!.date)}>
            {t("publish.previous")}
          </button>
          <details>
            <summary>{t("publish.earlier")}</summary>
            <ul className={styles.list}>
              {earlier.map((version) => (
                <li key={version.revision}>
                  <span className={styles.grow}>{t("versions.by", { date: date(version.date), name: version.author })}</span>
                  <button type="button" disabled={isBusy} aria-label={t("publish.backTo", { date: date(version.date) })} onClick={() => goBack(version.revision, version.date)}>
                    {t("publish.back")}
                  </button>
                </li>
              ))}
            </ul>
          </details>
        </>
      ) : null}
    </Dialog>
  );
}
