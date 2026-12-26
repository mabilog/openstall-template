"use client";

import { DEVICES, resolveTextSize, type TextSize } from "../../store/item";
import { useState } from "react";
import { useEditorContext } from "../editor-context";
import { useEditorText } from "../messages/use-editor-text";
import styles from "./fields.module.css";

const MIN = 10;
const MAX = 160;

export function TextSizeField({
  value,
  onChange,
}: {
  value: TextSize;
  onChange: (value: TextSize) => void;
}) {
  const { device: current } = useEditorContext();
  const t = useEditorText();
  const resolved = resolveTextSize(value);

  return (
    <fieldset className={styles.group}>
      <legend className={styles.legend}>{t("size.title")}</legend>
      {DEVICES.map(({ id }) => {
        const label = t(`device.${id}`);
        const isAuto = value[id] === "auto";
        return (
          <div
            key={id}
            className={styles.sizeRow}
            data-current={id === current || undefined}
          >
            <span className={styles.deviceName}>{label}</span>
            <input
              type="range"
              aria-label={t("size.slider", { device: label })}
              min={MIN}
              max={MAX}
              value={resolved[id]}
              onChange={(event) =>
                onChange({ ...value, [id]: Number(event.currentTarget.value) })
              }
            />
            <NumberBox
              label={t("size.box", { device: label })}
              min={MIN}
              max={MAX}
              value={resolved[id]}
              onChange={(size) => onChange({ ...value, [id]: size })}
            />
            {id === "desktop" ? (
              <span />
            ) : (
              <button
                type="button"
                className={styles.auto}
                aria-pressed={isAuto}
                aria-label={t("size.autoLabel", { device: label })}
                onClick={() =>
                  onChange({ ...value, [id]: isAuto ? resolved[id] : "auto" })
                }
              >
                {t("size.auto")}
              </button>
            )}
          </div>
        );
      })}
      <p className={styles.note}>
        {t("size.note")}
      </p>
    </fieldset>
  );
}

/** An empty or impossible number is ignored, and the last good one comes back on leaving the box. */
export function NumberBox({ label, min, max, step, value, onChange }: { label: string; min: number; max: number; step?: number; value: number; onChange: (value: number) => void }) {
  const [typed, setTyped] = useState<string | null>(null);
  return (
    <input
      type="number"
      className={styles.number}
      aria-label={label}
      min={min}
      max={max}
      step={step}
      value={typed ?? value}
      onChange={(event) => {
        setTyped(event.currentTarget.value);
        const size = Number(event.currentTarget.value);
        if (event.currentTarget.value !== "" && size >= min && size <= max) onChange(size);
      }}
      onBlur={() => setTyped(null)}
    />
  );
}
