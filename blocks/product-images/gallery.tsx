"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useProductChoice } from "@/builder/store/product-choice";
import styles from "./styles.module.css";

type Photo = { src: string; label: string; large: ReactNode; small: ReactNode };

/** The photos stand in a row that scrolls, so a finger can swipe them, also without JavaScript. */
export function Gallery({ photos, label, previous, next }: { photos: Photo[]; label: string; previous: string; next: string }) {
  const row = useRef<HTMLUListElement>(null);
  const settle = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [index, setIndex] = useState(0);
  const chosen = useProductChoice()?.variant?.photo;
  const chosenAt = photos.findIndex(({ src }) => src === chosen);

  const show = (to: number) => {
    if (!row.current || to < 0 || to >= photos.length) return;
    setIndex(to);
    row.current.scrollTo({ left: to * row.current.clientWidth });
  };
  useEffect(() => {
    if (chosenAt >= 0) row.current?.scrollTo({ left: chosenAt * row.current.clientWidth });
  }, [chosenAt]);
  useEffect(() => () => clearTimeout(settle.current), []);

  const arrow = (step: -1 | 1) => (
    <button type="button" aria-label={step < 0 ? previous : next} aria-disabled={step < 0 ? index === 0 : index === photos.length - 1} data-step={step} onClick={() => show(index + step)} />
  );
  return (
    <div className={styles.gallery} role="group" aria-label={label}>
      <ul
        ref={row}
        className={styles.row}
        data-part="photo"
        aria-label={label}
        tabIndex={photos.length > 1 ? 0 : undefined}
        onKeyDown={(event) => {
          if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
          event.preventDefault();
          show(index + (event.key === "ArrowLeft" ? -1 : 1));
        }}
        onScroll={({ currentTarget }) => {
          clearTimeout(settle.current);
          settle.current = setTimeout(() => setIndex(Math.round(currentTarget.scrollLeft / Math.max(1, currentTarget.clientWidth))), 120);
        }}
      >
        {photos.map(({ src, large }) => (
          <li key={src}>{large}</li>
        ))}
      </ul>
      {photos.length > 1 ? (
        <div className={styles.controls}>
          {arrow(-1)}
          <div className={styles.thumbs} data-part="thumbnails">
            {photos.map(({ src, label: name, small }, at) => (
              <button key={src} type="button" aria-label={name} aria-current={at === index || undefined} onClick={() => show(at)}>
                {small}
              </button>
            ))}
          </div>
          {arrow(1)}
        </div>
      ) : null}
    </div>
  );
}
