"use client";

import { useId, useState } from "react";
import { parsePrice, priceText } from "@/builder/content/edit-products";
import { useEditorLanguage, useEditorText } from "../messages/use-editor-text";
import { editor, getEditorState } from "../state/store";
import styles from "./fields.module.css";

type Props<Value> = {
  label: string;
  /** In a table the column says it, so the label is only read out. */
  isLabelHidden?: boolean;
  /** Names the box among everything that can be unfinished. */
  field: string;
  /** The screen, for the message that Save shows. */
  screen: string;
  itemId?: string;
  help?: string;
  wrong: string;
  inputMode?: "decimal" | "email";
  /** The saved value as text, and the way back: undefined when the text cannot be used. */
  text: string;
  read: (text: string) => Value | undefined;
  onChange: (value: Value) => void;
};

/** A box that takes only some texts. Only those reach the draft; until then, Save says where the wrong one is. */
export function CheckedBox<Value>({ label, isLabelHidden, field, screen, itemId, help, wrong, inputMode, text, read, onChange }: Props<Value>) {
  const t = useEditorText();
  const helpId = useId();
  const [typed, setTyped] = useState<string | null>(() => getEditorState().unfinished[field]?.text ?? null);
  const isWrong = typed !== null && read(typed) === undefined;
  const input = (
    <input
      inputMode={inputMode}
      aria-label={isLabelHidden ? label : undefined}
      aria-invalid={isWrong}
      aria-describedby={isWrong || help ? helpId : undefined}
      value={typed ?? text}
      onChange={(event) => {
        const next = event.currentTarget.value;
        const value = read(next);
        setTyped(next);
        editor.setUnfinished(field, value === undefined ? { text: next, where: t("products.cell", { variant: screen, column: label }), itemId } : null);
        if (value !== undefined) onChange(value);
      }}
      onBlur={() => !isWrong && setTyped(null)}
    />
  );
  const note = isWrong || help ? (
    <p id={helpId} className={isWrong ? styles.wrong : styles.note}>
      {isWrong ? wrong : help}
    </p>
  ) : null;
  if (isLabelHidden) return <>{input}{note}</>;
  return (
    <div className={styles.stack}>
      <label>
        {label}
        {input}
      </label>
      {note}
    </div>
  );
}

/** An amount of money, in whole cents. Empty is null. */
export function PriceBox({ value, onChange, ...props }: Omit<Props<number | null>, "text" | "read" | "wrong" | "inputMode"> & { value: number | null }) {
  const language = useEditorLanguage();
  return <CheckedBox {...props} inputMode="decimal" wrong={useEditorText()("products.priceWrong")} text={priceText(value, language)} read={parsePrice} onChange={onChange} />;
}
