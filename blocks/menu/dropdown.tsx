"use client";

import { useEffect, useRef, type ReactNode } from "react";
import styles from "./styles.module.css";

/** Opens with a click or the keyboard, also without JavaScript. Escape, a click elsewhere or leaving it with Tab closes it. */
export function Dropdown({ label, children }: { label: string; children: ReactNode }) {
  const details = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const own = details.current!;
    const closeOutside = ({ target }: Event) => {
      if (!own.contains(target as Node)) own.open = false;
    };
    own.ownerDocument.addEventListener("pointerdown", closeOutside);
    own.ownerDocument.addEventListener("focusin", closeOutside);
    return () => {
      own.ownerDocument.removeEventListener("pointerdown", closeOutside);
      own.ownerDocument.removeEventListener("focusin", closeOutside);
    };
  }, []);
  return (
    <details
      ref={details}
      className={styles.dropdown}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !event.currentTarget.open) return;
        // Only this closes, and not the phone's menu around it.
        event.preventDefault();
        event.currentTarget.open = false;
        event.currentTarget.querySelector("summary")!.focus();
      }}
    >
      <summary aria-label={label} />
      {children}
    </details>
  );
}
