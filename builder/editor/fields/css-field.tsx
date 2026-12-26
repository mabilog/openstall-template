"use client";

import { useEffect, useId, useRef, useState } from "react";
import { cssProblem, type CssScope } from "@/builder/content/css";
import { useEditorContext } from "../editor-context";
import { keepUndo } from "../keep-undo";
import { useEditorText } from "../messages/use-editor-text";
import { editor, getEditorState } from "../state/store";
import styles from "./css-field.module.css";

/** Long enough not to complain about half a word. */
const PAUSE = 400;

/**
 * A box for CSS, with line numbers and what is wrong under it. Only CSS that passes the check goes into the
 * draft; the rest waits in the editor's "unfinished" list. Give it a `key`, so each item has its own box.
 */
export function CssField({ scope, field, where, itemId, value, targets, onChange }: {
  scope: CssScope;
  /** Names the box among everything that can be unfinished. */
  field: string;
  /** What a person calls the place, for the message that Save shows. */
  where: string;
  itemId?: string;
  value: string;
  /** Selectors to put in with a click. */
  targets: { selector: string; label: string }[];
  onChange: (css: string) => void;
}) {
  const t = useEditorText();
  const id = useId();
  const box = useRef<HTMLTextAreaElement>(null);
  const numbers = useRef<HTMLDivElement>(null);
  /** What was typed and not checked yet. */
  const waiting = useRef<{ css: string; timer: ReturnType<typeof setTimeout> } | null>(null);
  // What is in the box while it is being typed or has an error; null means the box shows the draft.
  const [typed, setTyped] = useState<string | null>(() => getEditorState().unfinished[field]?.text ?? null);
  const [checked, setChecked] = useState(typed);
  const text = typed ?? value;
  const photos = Object.keys(useEditorContext().store.imageUrls);
  const problem = checked === null ? null : cssProblem(checked, scope, photos);

  const apply = (css: string) => {
    clearTimeout(waiting.current?.timer);
    waiting.current = null;
    setChecked(css);
    const isWrong = cssProblem(css, scope, photos) !== null;
    editor.setUnfinished(field, isWrong ? { text: css, where, itemId } : null);
    if (!isWrong && css !== value) onChange(css);
    return !isWrong;
  };
  // The timer must call the newest version, because the draft can change while it waits.
  const latest = useRef(apply);
  useEffect(() => {
    latest.current = apply;
  });
  useEffect(() => keepUndo(box.current), []);
  // Closing a window with Escape takes the box away without a blur.
  useEffect(() => () => void (waiting.current && latest.current(waiting.current.css)), []);

  const type = (css: string) => {
    setTyped(css);
    clearTimeout(waiting.current?.timer);
    waiting.current = { css, timer: setTimeout(() => latest.current(css), PAUSE) };
  };
  const insert = (selector: string) => {
    const at = box.current?.selectionStart ?? text.length;
    const before = text.slice(0, at);
    const start = `${before && !before.endsWith("\n") ? "\n" : ""}${selector} {\n  `;
    type(`${before}${start}\n}\n${text.slice(at)}`);
    requestAnimationFrame(() => {
      box.current?.focus();
      box.current?.setSelectionRange(at + start.length, at + start.length);
    });
  };

  return (
    <div className={styles.field}>
      <label htmlFor={id}>{t("css.title")}</label>
      <p className={styles.note}>{t(scope === "item" ? "css.itemHelp" : "css.storeHelp")}</p>
      <div className={styles.box} data-wrong={problem ? "" : undefined}>
        <div ref={numbers} className={styles.numbers} aria-hidden>
          {text.split("\n").map((_, index) => (
            <span key={index} data-wrong={problem?.line === index + 1 || undefined}>
              {index + 1}
            </span>
          ))}
        </div>
        <textarea
          id={id}
          ref={box}
          value={text}
          rows={scope === "item" ? 8 : 14}
          wrap="off"
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          aria-invalid={Boolean(problem)}
          aria-describedby={`${id}-problem`}
          onChange={(event) => type(event.currentTarget.value)}
          onScroll={(event) => {
            if (numbers.current) numbers.current.scrollTop = event.currentTarget.scrollTop;
          }}
          onBlur={() => {
            if (typed !== null && apply(typed)) setTyped(null);
          }}
        />
      </div>
      <p id={`${id}-problem`} role="status" className={styles.wrong}>
        {problem ? `${t("css.line", { line: problem.line })} ${t(`css.${problem.code}`, { text: problem.text })} ${t("css.kept")}` : ""}
      </p>
      {targets.length > 0 ? (
        <div className={styles.targets} role="group" aria-label={t("css.targets")}>
          <span className={styles.note}>{t("css.targets")}</span>
          {targets.map(({ selector, label }) => (
            <button key={selector} type="button" title={selector} onClick={() => insert(selector)}>
              {label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
