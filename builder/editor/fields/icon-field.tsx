"use client";

import { ICONS } from "@/blocks/icon/icons";
import { useLabel } from "../messages/use-editor-text";
import styles from "./fields.module.css";

export function IconField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const labelOf = useLabel();
  return (
    <fieldset className={styles.group}>
      <legend className={styles.legend}>{label}</legend>
      <div className={styles.icons}>
        {Object.entries(ICONS).map(([id, icon]) => (
          <label key={id} title={labelOf(icon.label)}>
            <input type="radio" aria-label={labelOf(icon.label)} checked={id === value} onChange={() => onChange(id)} />
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" dangerouslySetInnerHTML={{ __html: icon.shapes }} />
          </label>
        ))}
      </div>
    </fieldset>
  );
}
