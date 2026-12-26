"use client";

import { useId, useState } from "react";
import { serialize } from "@/builder/content/files";
import { LANGUAGES, type Locale } from "@/builder/content/schemas";
import { changedSlots, defaultText } from "@/builder/store/default-text";
import { useEditorContext } from "../editor-context";
import { useEditorText, type MessageKey } from "../messages/use-editor-text";
import { editor, getEditorState } from "../state/store";
import { Dialog } from "./dialog";
import styles from "./screens.module.css";

/** The place a text is used in, by the start of its key. A new place needs a line here and a name in the messages. */
const GROUPS: Record<string, MessageKey> = { header: "texts.group.header", footer: "texts.group.footer", language: "texts.group.language", country: "texts.group.country", price: "texts.group.price", product: "texts.group.product", collection: "texts.group.collection", cart: "texts.group.cart", media: "texts.group.media" };
const groupOf = (key: string): MessageKey => GROUPS[key.split(".")[0]!] ?? "texts.group.other";

/** Every fixed text of the store, in both languages. A text left empty shows the original. */
export function TextsScreen({ onClose }: { onClose: () => void }) {
  const t = useEditorText();
  const { content } = useEditorContext();
  // The keys found when the search was typed, so that a text being edited does not drop out of the list.
  const [search, setSearch] = useState<{ text: string; keys: string[] | null }>({ text: "", keys: null });
  const shown = (key: string, locale: Locale) => content.text[locale][key] || defaultText[locale][key] || "";
  const all = [...new Set(LANGUAGES.flatMap((locale) => [...Object.keys(defaultText[locale]), ...Object.keys(content.text[locale])]))].sort();
  const find = (text: string) => {
    const wanted = text.trim().toLowerCase();
    setSearch({ text, keys: all.filter((key) => [key, ...LANGUAGES.map((locale) => shown(key, locale))].some((own) => own.toLowerCase().includes(wanted))) });
  };
  const keys = search.keys ?? all;
  const groups = [...Object.values(GROUPS), "texts.group.other" as const].map((group) => ({ group, keys: keys.filter((key) => groupOf(key) === group) }));

  return (
    <Dialog title={t("texts.title")} onClose={onClose} wide>
      <p className={styles.note}>{t("texts.intro")}</p>
      <input type="search" aria-label={t("texts.search")} placeholder={t("texts.search")} value={search.text} onChange={(event) => find(event.currentTarget.value)} />
      {keys.length === 0 ? <p role="status">{t("texts.none")}</p> : null}
      {groups.map(({ group, keys: inGroup }) =>
        inGroup.length > 0 ? (
          <section key={group} aria-label={t(group)}>
            <h3>{t(group)}</h3>
            {inGroup.map((key) => (
              <div key={key} className={styles.texts}>
                {LANGUAGES.map((locale) => (
                  <TextBox key={locale} name={key} locale={locale} value={content.text[locale][key] ?? ""} />
                ))}
              </div>
            ))}
          </section>
        ) : null,
      )}
    </Dialog>
  );
}

function TextBox({ name, locale, value }: { name: string; locale: Locale; value: string }) {
  const t = useEditorText();
  const { content } = useEditorContext();
  const id = useId();
  const path = `content/text/${locale}.json`;
  const field = `${path} ${name}`;
  const original = defaultText[locale][name];
  // A text that lost a slot waits here, and stays out of the draft.
  const [wrong, setWrong] = useState<string | null>(() => getEditorState().unfinished[field]?.text ?? null);
  const slots = wrong === null || original === undefined ? [] : changedSlots(original, wrong);
  const label = original ?? name;

  const change = (text: string) => {
    const isWrong = original !== undefined && text.trim() !== "" && changedSlots(original, text).length > 0;
    setWrong(isWrong ? text : null);
    editor.setUnfinished(field, isWrong ? { text, where: `${t("texts.title")}: ${label}` } : null);
    if (isWrong) return;
    const { [name]: _, ...rest } = content.text[locale];
    // An empty text that has no original stays in the list, or it could never be filled in again.
    editor.setFiles({ [path]: serialize({ schemaVersion: 1, text: text || original === undefined ? { ...rest, [name]: text } : rest }) });
  };

  return (
    <div className={styles.field}>
      <label htmlFor={id}>
        {label} <span className={styles.note}>({t(`language.${locale}`)})</span>
      </label>
      <input id={id} lang={locale} value={wrong ?? value} placeholder={original} aria-invalid={wrong !== null} aria-describedby={`${id}-wrong`} onChange={(event) => change(event.currentTarget.value)} />
      <p id={`${id}-wrong`} role="status" className={styles.wrong}>
        {wrong === null ? "" : t("texts.slots", { slots: slots.join(" ") })}
      </p>
      {original !== undefined && (wrong ?? value) !== "" && (wrong ?? value) !== original ? (
        <button type="button" aria-label={t("texts.resetLabel", { text: `${original} (${t(`language.${locale}`)})` })} onClick={() => change("")}>
          {t("texts.reset")}
        </button>
      ) : null}
    </div>
  );
}
