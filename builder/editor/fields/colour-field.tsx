"use client";

import { useId } from "react";
import type { Scheme } from "@/builder/content/schemas";
import { contrastPairs, MIN_TEXT_CONTRAST, type PairId } from "@/builder/store/contrast";
import type { EditorText } from "../messages/use-editor-text";
import styles from "./colour-field.module.css";

const HEX = /^#[0-9a-fA-F]{6}$/;

/** The contrast of each text pair in a scheme. Below 4.5 to 1 the line says so in words, not only in colour. */
export function ContrastList({ colours, only, t }: { colours: Scheme; only?: PairId[]; t: EditorText }) {
  return (
    <ul className={styles.contrast} aria-label={t("theme.contrast.title")}>
      {contrastPairs(colours).filter(({ id }) => !only || only.includes(id)).map(({ id, ratio }) => {
        const low = ratio < MIN_TEXT_CONTRAST;
        return (
          <li key={id} data-low={low || undefined}>
            {t("theme.contrast.line", { pair: t(`theme.pair.${id}`), ratio: ratio.toFixed(2) })}
            {low ? <span className={styles.warning}> {t("theme.contrast.low")}</span> : null}
          </li>
        );
      })}
    </ul>
  );
}

/** A colour typed as #rrggbb, with a colour picker beside it. Only a full colour reaches the theme. */
export function ColourField({ label, value, onChange, t }: { label: string; value: string; onChange: (value: string) => void; t: EditorText }) {
  const hint = useId();
  return (
    <div className={styles.colour}>
      <label className={styles.field}>
        {label}
        <input
          // The key restarts the box when the theme changes from outside, so a half-typed value never sticks.
          key={value}
          type="text"
          defaultValue={value}
          spellCheck={false}
          aria-describedby={hint}
          onBlur={(event) => {
            const next = event.currentTarget.value.trim().toLowerCase();
            if (HEX.test(next) && next !== value.toLowerCase()) onChange(next);
            else event.currentTarget.value = value;
          }}
        />
      </label>
      <input type="color" aria-label={t("theme.colour.picker", { colour: label })} value={value.toLowerCase()} onChange={(event) => onChange(event.currentTarget.value)} />
      <span id={hint} className={styles.hint}>
        {t("theme.colour.invalid")}
      </span>
    </div>
  );
}
