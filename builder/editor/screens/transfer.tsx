"use client";

import { useState } from "react";
import { listChanges } from "@/builder/content/edit";
import { pagePath, templateOf } from "@/builder/content/files";
import type { LinkPlace } from "@/builder/content/check";
import type { PageFile } from "@/builder/content/schemas";
import { localize } from "@/builder/store/store-data";
import { useEditorContext } from "../editor-context";
import { useDateText, useDefinitions, useEditorText } from "../messages/use-editor-text";
import { RequestError } from "../state/api";
import { useFileName } from "../state/content";
import { openErrors, useEditorState } from "../state/store";
import { applyPlan, exportBundle, planImport, type Plan } from "../state/transfer";
import { Dialog, ErrorNote } from "./dialog";
import styles from "./screens.module.css";

const asError = (error: unknown) => (error instanceof RequestError ? error : new RequestError("unknown", String(error)));

/** Moves a whole store, or one page, to another project as one file. */
export function TransferScreen({ onClose, onOpen }: { onClose: () => void; onOpen: (pageId: string) => void }) {
  const t = useEditorText();
  const { pageId, content, store, role } = useEditorContext();
  const state = useEditorState();
  const [message, setMessage] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<RequestError | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const page = templateOf(pageId) ? undefined : content.pages[pageId];
  const isSaved = Boolean(page && state.saved?.files[pagePath(pageId)]);
  const hasUnsaved = Object.keys(state.draft).length > 0 || openErrors(state).length > 0;

  const run = async (work: () => Promise<string>) => {
    setError(null);
    setPlan(null);
    setMessage("");
    setIsBusy(true);
    try {
      setMessage(await work());
    } catch (reason) {
      setMessage("");
      setError(asError(reason));
    }
    setIsBusy(false);
  };
  const save = (id: string | null) =>
    run(async () => {
      const file = await exportBundle(id, (number, total) => setMessage(t("transfer.reading", { number, total })));
      const url = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = url;
      link.download = `openstall-${id ? `page-${page!.slug || "home"}` : "store"}-${new Date().toISOString().slice(0, 10)}.zip`;
      link.click();
      // The browser may still be reading it.
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      return t("transfer.done");
    });
  const open = (file: File) =>
    run(async () => {
      setMessage(t("transfer.checking"));
      setPlan(await planImport(file));
      return "";
    });
  const apply = (ready: Plan) => {
    if (!ready.pageId && Object.keys(state.draft).length > 0 && !window.confirm(t("transfer.confirm"))) return;
    applyPlan(ready);
    onOpen(ready.pageId ?? pageId);
  };

  return (
    <Dialog title={t("transfer")} onClose={onClose}>
      <h3>{t("transfer.export")}</h3>
      <p className={styles.note}>{t("transfer.exportNote")}</p>
      {hasUnsaved ? <p>{t("transfer.unsaved")}</p> : null}
      <div className={styles.row}>
        <button type="button" disabled={isBusy} onClick={() => void save(null)}>
          {t("transfer.exportStore")}
        </button>
        {page && isSaved ? (
          <button type="button" disabled={isBusy} onClick={() => void save(pageId)}>
            {t("transfer.exportPage", { name: localize(store, page.title) || t("untitled") })}
          </button>
        ) : null}
      </div>
      {isSaved ? null : <p className={styles.note}>{t("transfer.noPage")}</p>}

      <h3>{t("transfer.import")}</h3>
      <p className={styles.note}>{t("transfer.importNote")}</p>
      {role === "owner" ? <p className={styles.note}>{t("transfer.ownerNote")}</p> : null}
      <label className={styles.field}>
        {t("transfer.file")}
        <input
          type="file"
          accept=".zip,application/zip"
          disabled={isBusy}
          onChange={(event) => {
            const [file] = event.currentTarget.files ?? [];
            // So that the same file can be chosen again.
            event.currentTarget.value = "";
            if (file) void open(file);
          }}
        />
      </label>
      <p role="status">{message}</p>
      <ErrorNote error={error} />
      {plan ? <PlanNote plan={plan} onApply={() => apply(plan)} /> : null}
    </Dialog>
  );
}

function PlanNote({ plan, onApply }: { plan: Plan; onApply: () => void }) {
  const t = useEditorText();
  const dateText = useDateText();
  const fileName = useFileName();
  const definitions = useDefinitions();
  const { manifest, before, after, pageId, photos, converted, missing, brokenLinks, lostReviews } = plan;
  const changes = listChanges(before, after, fileName);
  const placeText = (path: string, place: LinkPlace) => {
    if (place.kind === "menu") return t("place.menu", { name: place.name });
    if (place.kind === "redirect") return t("transfer.redirect", { from: place.from });
    return t("place.item", { name: definitions[place.type]?.label ?? place.type, page: fileName(path, after) });
  };
  return (
    <section className={styles.dialogBody} style={{ padding: 0 }}>
      <h4>{t(`transfer.${manifest.kind}`, { date: dateText(manifest.createdAt) })}</h4>
      {pageId ? <p>{t("transfer.address", { slug: (JSON.parse(after[pagePath(pageId)]!) as PageFile).slug })}</p> : null}
      {missing.length > 0 ? <p className={styles.banner}>{t("transfer.missing", { names: missing.join(", ") })}</p> : null}
      {lostReviews > 0 ? <p className={styles.banner}>{t("transfer.lostReviews", { count: lostReviews })}</p> : null}
      {changes.length === 0 ? <p>{t("transfer.same")}</p> : <h4>{t("transfer.changes")}</h4>}
      <ul className={styles.list}>
        {changes.map(({ path, id, kind, name }) => (
          <li key={`${path}${id ?? ""}`}>
            <span className={styles.tag}>{t(`changes.${kind}`)}</span>
            <span className={styles.grow}>{name}</span>
          </li>
        ))}
      </ul>
      {photos.length > 0 ? <p>{t("transfer.photos", { count: photos.length })}</p> : null}
      {converted.length > 0 ? <p>{t("transfer.converted", { names: converted.join(", ") })}</p> : null}
      {brokenLinks.length > 0 ? (
        <div>
          <p>{t("transfer.broken")}</p>
          <ul>
            {brokenLinks.map(({ path, place }, index) => (
              <li key={index}>{placeText(path, place)}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {changes.length > 0 ? (
        <>
          <p className={styles.note}>{t("transfer.applyNote")}</p>
          <button type="button" className={styles.primary} onClick={onApply}>
            {t("transfer.apply")}
          </button>
        </>
      ) : null}
    </section>
  );
}
