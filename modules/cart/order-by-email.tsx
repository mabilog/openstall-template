"use client";

import { useState } from "react";
import { orderEmail } from "@/builder/cart/order-email";
import { t } from "@/builder/store/text";
import styles from "./styles.module.css";

/** Opens the shopper's own email app with the order. The cart stays, because the page cannot know whether they sent it. */
export function OrderByEmail(props: Parameters<typeof orderEmail>[0]) {
  const { store, to } = props;
  const { href, order, isCut } = orderEmail(props);
  // The order that was copied, so the word goes away when the cart changes.
  const [copied, setCopied] = useState<{ order: string; isDone: boolean } | null>(null);
  const answer = copied?.order === order ? copied : null;
  const copy = () => {
    // There is no clipboard on an address without https, and a browser may refuse it.
    const done = (isDone: boolean) => setCopied({ order, isDone });
    if (!navigator.clipboard) return done(false);
    navigator.clipboard.writeText(order).then(() => done(true), () => done(false));
  };
  return (
    <div className={styles.order}>
      <a href={href} className={styles.button} data-part="button">
        {t(store, "order.send")}
      </a>
      <p>{t(store, "order.request")}</p>
      {isCut ? <p className={styles.problem}>{t(store, "order.long")}</p> : null}
      <p>
        {t(store, "order.write")} <a href={`mailto:${to}`}>{to}</a>
      </p>
      <div className={styles.copy}>
        <button type="button" onClick={copy}>
          {t(store, "order.copy")}
        </button>
        <span role="status">{answer ? t(store, answer.isDone ? "order.copied" : "order.copyByHand") : ""}</span>
      </div>
      {answer && !answer.isDone ? <textarea readOnly rows={8} value={order} aria-label={t(store, "order.copyByHand")} onFocus={(event) => event.currentTarget.select()} /> : null}
    </div>
  );
}
