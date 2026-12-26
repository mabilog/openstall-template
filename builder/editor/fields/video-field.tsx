"use client";

import { useId, useState } from "react";
import { PLAYER, playerUrl, readVideo, type Video } from "@/builder/store/youtube";
import { useEditorText } from "../messages/use-editor-text";
import styles from "./fields.module.css";

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

/** Takes a pasted link and keeps only what it says: which video, and from where. */
export function VideoField({ label, value, onChange }: { label: string; value: Video | null; onChange: (value: Video | null) => void }) {
  const t = useEditorText();
  const helpId = useId();
  const [typed, setTyped] = useState("");
  const [isTesting, setIsTesting] = useState(false);
  const isWrong = typed.trim() !== "" && !readVideo(typed);
  return (
    <fieldset className={styles.group}>
      <legend className={styles.legend}>{label}</legend>
      <div className={styles.stack}>
        <p className={styles.linkName}>{value ? t("video.now", { id: value.id, start: clock(value.start) }) : t("video.none")}</p>
        <label>
          {t("video.link")}
          <input
            value={typed}
            aria-invalid={isWrong}
            aria-describedby={helpId}
            placeholder="https://"
            onChange={(event) => {
              setTyped(event.currentTarget.value);
              setIsTesting(false);
              const video = readVideo(event.currentTarget.value);
              if (video) onChange(video);
            }}
          />
        </label>
        <p id={helpId} role="status" className={isWrong ? styles.wrong : styles.note}>
          {t(isWrong ? "video.wrong" : "video.help")}
        </p>
        {value ? (
          <div className={styles.choices}>
            <button type="button" aria-expanded={isTesting} onClick={() => setIsTesting(!isTesting)}>
              {t(isTesting ? "video.stop" : "video.test")}
            </button>
            <button
              type="button"
              onClick={() => {
                setTyped("");
                setIsTesting(false);
                onChange(null);
              }}
            >
              {t("video.remove")}
            </button>
          </div>
        ) : null}
        {value && isTesting ? <iframe {...PLAYER} title={t("video.test")} src={playerUrl(value)} className={styles.video} data-tall={value.tall} /> : null}
      </div>
    </fieldset>
  );
}
