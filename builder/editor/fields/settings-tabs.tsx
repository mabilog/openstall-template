"use client";

import { createUsePuck, FieldTab } from "@puckeditor/core";
import type { ReactNode } from "react";
import type { Locks } from "@/builder/content/schemas";
import { useEditorContext } from "../editor-context";
import { useEditorText } from "../messages/use-editor-text";
import styles from "./fields.module.css";

const usePuck = createUsePuck();

/** What an owner may not change in the selected item. Blocks follow their module. */
function useLockedSettings(): (name: string) => boolean {
  const { role } = useEditorContext();
  const locks = usePuck((state) => state.selectedItem?.props.locks as Locks | undefined);
  const parentLocks = usePuck((state) => (state.selectedItem ? (state.getParentById(state.selectedItem.props.id)?.props?.locks as Locks | undefined) : undefined));
  if (role === "developer") return () => false;
  return (name) =>
    locks?.settings === true ||
    parentLocks?.settings === true ||
    (Array.isArray(locks?.settings) && locks.settings.includes(name)) ||
    (["visibility", "css"].includes(name) && Boolean(locks?.position));
}

export function SettingsTabs({ fields, contentNames, styleNames, notes, hasLocks }: {
  fields: Record<string, ReactNode>;
  contentNames: string[];
  styleNames: string[];
  notes: Record<string, string | undefined>;
  hasLocks: boolean;
}) {
  const t = useEditorText();
  const isLocked = useLockedSettings();
  const show = (names: string[]) =>
    names.map((name) =>
      fields[name] ? (
        <fieldset key={name} className={styles.locked} disabled={isLocked(name)} inert={isLocked(name)} data-locked={isLocked(name) || undefined}>
          {fields[name]}
          {notes[name] ? <p className={styles.note}>{notes[name]}</p> : null}
        </fieldset>
      ) : null,
    );
  const isAnyLocked = [...contentNames, ...styleNames, "visibility"].some(isLocked);
  const lockNote = isAnyLocked ? <p className={styles.note}>{t("locked")}</p> : null;

  return (
    <>
      <FieldTab label={t("tab.content")} value="content">
        {lockNote}
        {show(contentNames)}
      </FieldTab>
      <FieldTab label={t("tab.style")} value="style">
        {lockNote}
        {show(styleNames)}
      </FieldTab>
      <FieldTab label={t("tab.visibility")} value="visibility">
        {show(["visibility"])}
      </FieldTab>
      {hasLocks ? (
        <FieldTab label={t("tab.locks")} value="locks">
          {fields.locks}
        </FieldTab>
      ) : null}
    </>
  );
}
