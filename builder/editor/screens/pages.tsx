"use client";

import { useState } from "react";
import { copyItem, slugFrom } from "@/builder/content/edit";
import { pagePath, serialize } from "@/builder/content/files";
import type { PageFile } from "@/builder/content/schemas";
import { localize } from "@/builder/store/store-data";
import { useEditorContext } from "../editor-context";
import { isFixedPage, slugProblem } from "../fields/fields";
import { useEditorText } from "../messages/use-editor-text";
import { useLinkPlaces } from "../state/shop";
import { editor, useEditorState } from "../state/store";
import { Dialog } from "./dialog";
import styles from "./screens.module.css";

export function PagesScreen({ onClose, onOpen }: { onClose: () => void; onOpen: (id: string) => void }) {
  const t = useEditorText();
  const placesOf = useLinkPlaces();
  const state = useEditorState();
  const { content, store, pageId, language } = useEditorContext();
  const [name, setName] = useState("");
  const [address, setAddress] = useState<string | null>(null);
  const [source, setSource] = useState("");
  const pages = Object.values(content.pages);
  const slug = address ?? slugFrom(name);
  const problem = slug ? slugProblem(slug, pages) : null;
  const title = (page: PageFile) => localize(store, page.title) || t("untitled");

  const create = () => {
    const id = `page-${crypto.randomUUID().slice(0, 8)}`;
    const copied = content.pages[source];
    const page: PageFile = {
      schemaVersion: 1,
      id,
      slug,
      title: { [language]: name.trim() },
      seo: { title: {}, description: {}, image: null },
      modules: (copied?.modules ?? []).map(copyItem),
    };
    editor.setFiles({ [pagePath(id)]: serialize(page) });
    onOpen(id);
    onClose();
  };
  const remove = (page: PageFile) => {
    const list = placesOf(content, (link) => link.kind === "page" && link.pageId === page.id).map((place) => `• ${place}`);
    const question = [t("pages.deleteConfirm", { name: title(page) }), ...(list.length > 0 ? ["", t("pages.deleteLinks"), ...list] : [])].join("\n");
    if (!window.confirm(question)) return;
    if (page.id === pageId) onOpen("home");
    editor.setFiles({ [pagePath(page.id)]: null });
  };
  const change = (id: string) => {
    const [before, after] = [state.saved?.files[pagePath(id)], state.draft[pagePath(id)]];
    if (after === undefined) return null;
    return t(before === undefined ? "changes.added" : "changes.changed");
  };

  return (
    <Dialog title={t("pages")} onClose={onClose}>
      <ul className={styles.list}>
        {pages.map((page) => (
          <li key={page.id}>
            <button
              type="button"
              aria-label={t("pages.open", { name: title(page) })}
              onClick={() => {
                onOpen(page.id);
                onClose();
              }}
            >
              {title(page)}
            </button>
            <span className={`${styles.grow} ${styles.note}`}>/{page.slug}</span>
            {change(page.id) ? <span className={styles.tag}>{t("pages.stateOf", { state: change(page.id)! })}</span> : null}
            {isFixedPage(page.id) ? (
              <span className={styles.note}>{t("pages.fixed")}</span>
            ) : (
              <button type="button" aria-label={t("pages.deleteLabel", { name: title(page) })} onClick={() => remove(page)}>
                {t("delete")}
              </button>
            )}
          </li>
        ))}
      </ul>
      <form
        className={styles.dialogBody}
        style={{ padding: 0 }}
        onSubmit={(event) => {
          event.preventDefault();
          if (name.trim() && slug && !problem) create();
        }}
      >
        <h3>{t("pages.new")}</h3>
        <label className={styles.field}>
          {t("page.name")}
          <input value={name} required maxLength={100} onChange={(event) => setName(event.currentTarget.value)} />
        </label>
        <label className={styles.field}>
          {t("page.address")}
          <input value={slug} required aria-invalid={Boolean(problem)} onChange={(event) => setAddress(event.currentTarget.value)} />
        </label>
        {problem ? <p role="alert">{t(problem)}</p> : null}
        <label className={styles.field}>
          {t("pages.start")}
          <select value={source} onChange={(event) => setSource(event.currentTarget.value)}>
            <option value="">{t("pages.empty")}</option>
            {pages.map((page) => (
              <option key={page.id} value={page.id}>
                {t("pages.copyOf", { name: title(page) })}
              </option>
            ))}
          </select>
        </label>
        <button className={styles.primary} disabled={!name.trim() || !slug || Boolean(problem)}>
          {t("pages.create")}
        </button>
      </form>
    </Dialog>
  );
}
