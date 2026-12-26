"use client";

import { Children, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import styles from "./styles.module.css";

/** The first few, and a button for as many again each time. */
export function ShowMore({ first, label, children }: { first: number; label: string; children: ReactNode }) {
  const list = useRef<HTMLUListElement>(null);
  const [times, setTimes] = useState(1);
  const all = Children.toArray(children);
  const shown = first * times;
  const more = () => {
    flushSync(() => setTimes((now) => now + 1));
    // To the first new one, since the button may be gone.
    (list.current?.children[shown] as HTMLElement | undefined)?.focus();
  };
  if (all.length === 0) return null;
  return (
    <>
      <ul ref={list} className={styles.list}>
        {all.slice(0, shown).map((review, index) => (
          <li key={index} tabIndex={-1}>
            {review}
          </li>
        ))}
      </ul>
      {all.length > shown ? (
        <button type="button" className={styles.more} data-part="button" onClick={more}>
          {label}
        </button>
      ) : null}
    </>
  );
}
