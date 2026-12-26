"use client";

import { Drawer } from "@puckeditor/core";
import { useState } from "react";
import { addableTo } from "@/builder/content/edit";
import { pagePath } from "@/builder/content/files";
import { useEditorContext } from "./editor-context";
import { useDefinitions, useEditorText } from "./messages/use-editor-text";
import styles from "./editor.module.css";

/** Every module and block, to drag or to add with a button. */
export function AddPanel({ onAdd }: { onAdd: (type: string) => void }) {
  const t = useEditorText();
  const definitions = useDefinitions();
  const [search, setSearch] = useState("");
  const matches = (type: string) => definitions[type]!.label.toLowerCase().includes(search.trim().toLowerCase());
  const addable = addableTo(pagePath(useEditorContext().pageId));
  const groups = (["modules", "blocks"] as const).map((group) => ({ group, types: addable[group].filter(matches) }));

  return (
    <>
      <p className={styles.hint}>{t("add.hint")}</p>
      <input className={styles.search} type="search" aria-label={t("add.search")} placeholder={t("add.search")} value={search} onChange={(event) => setSearch(event.currentTarget.value)} />
      {groups.every(({ types }) => types.length === 0) ? <p className={styles.hint}>{t("add.none")}</p> : null}
      {groups.map(({ group, types }) =>
        types.length > 0 ? (
          <section key={group}>
            <h3 className={styles.groupTitle}>{t(`add.${group}`)}</h3>
            {types.map((type) => (
              <div key={type} className={styles.addRow}>
                <Drawer>
                  <Drawer.Item name={type} label={definitions[type]!.label}>
                    {() => (
                      <span className={styles.addItem}>
                        <span className={styles.picture} data-kind={type.toLowerCase()} data-group={group} aria-hidden />
                        {definitions[type]!.label}
                      </span>
                    )}
                  </Drawer.Item>
                </Drawer>
                <button type="button" aria-label={t("add.item", { name: definitions[type]!.label })} onClick={() => onAdd(type)}>
                  {t("add")}
                </button>
              </div>
            ))}
          </section>
        ) : null,
      )}
    </>
  );
}
