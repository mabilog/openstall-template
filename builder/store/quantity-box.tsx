"use client";

import { useId, useState } from "react";
import { MOST } from "@/builder/cart/totals";
import { t, type ClientStore } from "./text";
import styles from "./quantity-box.module.css";

/** From 1 to 99. An emptied box keeps the last number, and shows it again once the shopper leaves. Needs the texts of "product". */
export function QuantityBox({ store, label, isLabelHidden, value, onChange }: { store: ClientStore; label: string; isLabelHidden?: boolean; value: number; onChange: (value: number) => void }) {
  const id = useId();
  const [typed, setTyped] = useState<string | null>(null);
  const step = (by: -1 | 1) => (
    <button
      type="button"
      aria-label={`${t(store, by < 0 ? "product.less" : "product.more")}${isLabelHidden ? `: ${label}` : ""}`}
      aria-disabled={by < 0 ? value <= 1 : value >= MOST}
      onClick={() => {
        setTyped(null);
        onChange(Math.min(MOST, Math.max(1, value + by)));
      }}
    >
      {by < 0 ? "−" : "+"}
    </button>
  );
  return (
    <div className={styles.quantity}>
      <label htmlFor={id} className={isLabelHidden ? "visually-hidden" : undefined}>
        {label}
      </label>
      <div className={styles.box}>
        {step(-1)}
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={1}
          max={MOST}
          value={typed ?? value}
          onChange={(event) => {
            const text = event.currentTarget.value;
            setTyped(text);
            if (/^\d+$/.test(text) && Number(text) > 0) onChange(Math.min(MOST, Number(text)));
          }}
          onBlur={() => setTyped(null)}
        />
        {step(1)}
      </div>
    </div>
  );
}
