"use client";

import {
  DEVICES,
  isHiddenEverywhere,
  VISIBLE_EVERYWHERE,
  type Visibility,
} from "../../store/item";
import { useEditorText } from "../messages/use-editor-text";
import styles from "./fields.module.css";

export function VisibilityField({
  value = VISIBLE_EVERYWHERE,
  onChange,
}: {
  value?: Visibility;
  onChange: (value: Visibility) => void;
}) {
  const t = useEditorText();
  return (
    <fieldset className={styles.group}>
      <legend className={styles.legend}>{t("visibility.title")}</legend>
      {DEVICES.map((device) => (
        <label key={device.id} className={styles.switchRow}>
          <span>{t(`visibility.${device.id}`)}</span>
          <input
            type="checkbox"
            role="switch"
            className={styles.switch}
            checked={value[device.id]}
            onChange={(event) =>
              onChange({ ...value, [device.id]: event.currentTarget.checked })
            }
          />
        </label>
      ))}
      {isHiddenEverywhere(value) ? (
        <p className={styles.note}>
          {t("visibility.none")}
        </p>
      ) : null}
    </fieldset>
  );
}
