"use client";

import { useRef, useState, type ReactNode } from "react";
import styles from "./photo-window.module.css";

type Props = {
  /** `label` is what the button and the window are called. */
  photos: { src: string; label: string; small: ReactNode; large: ReactNode }[];
  previous: string;
  next: string;
  close: string;
  /** Around the small photos. */
  className?: string;
};

/** Small photos that open larger in a window. The browser keeps focus inside it and gives it back. */
export function PhotoWindow({ photos, previous, next, close, className }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<number | null>(null);
  const count = photos.length;
  const step = (by: number) => setOpen((now) => ((now ?? 0) + by + count) % count);
  return (
    <>
      <div className={className}>
        {photos.map(({ src, label, small }, index) => (
          <button
            key={src}
            type="button"
            className={styles.open}
            aria-label={label}
            aria-haspopup="dialog"
            onClick={() => {
              setOpen(index);
              dialog.current?.showModal();
            }}
          >
            {small}
          </button>
        ))}
      </div>
      <dialog
        ref={dialog}
        className={styles.window}
        aria-label={photos[open ?? 0]?.label}
        onClose={() => setOpen(null)}
        onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
        onKeyDown={(event) => {
          if (count > 1 && (event.key === "ArrowLeft" || event.key === "ArrowRight")) step(event.key === "ArrowLeft" ? -1 : 1);
        }}
      >
        <div className={styles.large}>{open === null ? null : photos[open]?.large}</div>
        <div className={styles.controls}>
          {count > 1 ? (
            <>
              <button type="button" onClick={() => step(-1)}>
                {previous}
              </button>
              <button type="button" onClick={() => step(1)}>
                {next}
              </button>
            </>
          ) : null}
          <button type="button" onClick={() => dialog.current?.close()}>
            {close}
          </button>
        </div>
      </dialog>
    </>
  );
}
