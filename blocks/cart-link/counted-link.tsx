"use client";

import { useCartCount } from "@/builder/cart/cart";
import { t, type ClientStore } from "@/builder/store/text";
import styles from "./styles.module.css";

export function CountedLink({ store, href, look, isCurrent }: { store: ClientStore; href: string; look: "icon" | "word" | "both"; isCurrent: boolean }) {
  const count = useCartCount();
  return (
    <a href={href} className={styles.link} data-part="link" aria-label={count ? t(store, "cart.linkCount", { count }) : t(store, "cart.link")} aria-current={isCurrent ? "page" : undefined}>
      {look === "word" ? null : (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M5 8h14l-1 12H6zM8.5 8V7a3.5 3.5 0 0 1 7 0v1" />
        </svg>
      )}
      {look === "icon" ? null : <span>{t(store, "cart.link")}</span>}
      {count ? (
        <span className={styles.count} data-part="count">
          {count}
        </span>
      ) : null}
    </a>
  );
}
