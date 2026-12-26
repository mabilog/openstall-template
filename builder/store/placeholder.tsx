import styles from "./section.module.css";

/** Stands where a photo will be, in the editor only. It has no words, so it needs no language. */
export function Placeholder({ className }: { className?: string }) {
  return (
    <span className={`${styles.placeholder} ${className ?? ""}`} data-part="placeholder" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" strokeWidth="1.2">
        <rect x="3" y="4" width="18" height="16" rx="1.5" />
        <circle cx="8.5" cy="9.5" r="1.8" />
        <path d="m4 18 5.5-5 3.5 3 3-2.5 4.5 4" />
      </svg>
    </span>
  );
}
