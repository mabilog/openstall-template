"use client";

import { useState } from "react";
import { moved } from "@/builder/content/edit-products";
import type { ImageRef } from "@/builder/content/schemas";
import { useEditorText } from "../messages/use-editor-text";
import { PhotoError, preparePhoto } from "../photo";
import { editor } from "../state/store";
import { ImageField } from "./fields";
import styles from "./fields.module.css";

/** Up, down and remove for one row of a list. `name` says which row, for people who hear the buttons. */
export function RowButtons({ name, index, count, onMove, onRemove }: { name: string; index: number; count: number; onMove: (step: -1 | 1) => void; onRemove?: () => void }) {
  const t = useEditorText();
  const move = (step: -1 | 1) => (
    <button
      type="button"
      aria-label={t(step < 0 ? "row.up" : "row.down", { name })}
      // Not `disabled`, which would take the keyboard focus away once a row reaches the end.
      aria-disabled={step < 0 ? index === 0 : index === count - 1}
      onClick={(event) => {
        const button = event.currentTarget;
        onMove(step);
        requestAnimationFrame(() => button.focus());
      }}
    >
      {step < 0 ? "↑" : "↓"}
    </button>
  );
  return (
    <span className={styles.rowButtons}>
      {move(-1)}
      {move(1)}
      {onRemove ? (
        <button type="button" aria-label={t("row.remove", { name })} onClick={onRemove}>
          {t("photo.remove")}
        </button>
      ) : null}
    </span>
  );
}

/** Several photos in order. `onChange` gets a function, because photos become ready one after another. */
export function PhotosField({ value, onChange }: { value: ImageRef[]; onChange: (change: (now: ImageRef[]) => ImageRef[]) => void }) {
  const t = useEditorText();
  const [state, setState] = useState<"idle" | "working" | PhotoError["reason"]>("idle");

  const add = async (files: File[]) => {
    setState("working");
    let problem: PhotoError["reason"] | null = null;
    for (const file of files) {
      try {
        const { photo, image } = await preparePhoto(file);
        editor.addPhoto(photo);
        onChange((now) => (now.some(({ src }) => src === image.src) ? now : [...now, image]));
      } catch (error) {
        problem = error instanceof PhotoError ? error.reason : "broken";
      }
    }
    setState(problem ?? "idle");
  };

  return (
    <div className={styles.stack}>
      {value.map((photo, index) => {
        const name = t("photos.one", { number: index + 1 });
        return (
          <div key={photo.src} className={styles.row}>
            <ImageField
              label={index === 0 ? t("photos.main") : name}
              value={photo}
              onChange={(next) => onChange((now) => now.flatMap((entry) => (entry.src !== photo.src ? entry : (next ?? []))))}
            />
            <RowButtons name={name} index={index} count={value.length} onMove={(step) => onChange((now) => moved(now, index, step))} />
          </div>
        );
      })}
      <label className={styles.drop}>
        {t("photos.add")}
        <input
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          onChange={(event) => {
            void add([...(event.currentTarget.files ?? [])]);
            event.currentTarget.value = "";
          }}
        />
      </label>
      <p role="status" className={state === "idle" || state === "working" ? styles.note : styles.wrong}>
        {state === "idle" ? "" : t(`photo.${state}`)}
      </p>
    </div>
  );
}
