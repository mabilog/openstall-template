"use client";

import { useState } from "react";
import { allImages, cssImages } from "@/builder/content/check";
import type { ImageRef } from "@/builder/content/schemas";
import { useEditorContext } from "../editor-context";
import { useEditorText } from "../messages/use-editor-text";
import { RequestError } from "../state/api";
import { useFileName } from "../state/content";
import { editor, filesOf, imageUrlsOf, useEditorState } from "../state/store";
import { Dialog, ErrorNote } from "./dialog";
import styles from "./screens.module.css";

/** Reads a photo's size, which its reference must hold so that pages do not jump. */
async function measure(url: string): Promise<{ width: number; height: number }> {
  const image = new Image();
  image.src = url;
  await image.decode();
  return { width: image.naturalWidth || 1, height: image.naturalHeight || 1 };
}

export function PhotoLibrary({ onClose, onUse }: { onClose: () => void; onUse?: (image: ImageRef) => void }) {
  const t = useEditorText();
  const name = useFileName();
  const { content } = useEditorContext();
  const state = useEditorState();
  const [search, setSearch] = useState("");
  const [error, setError] = useState<RequestError | null>(null);
  const used = allImages(content);
  const places = [...used.map(({ path, image }) => ({ path, src: image.src })), ...cssImages(content)];
  const urls = imageUrlsOf(state);
  const shown = Object.keys(urls).filter((src) => src.includes(search.trim().toLowerCase()));

  const choose = async (src: string) => {
    const known = used.find(({ image }) => image.src === src)?.image;
    onUse?.(known ?? { src, alt: {}, decorative: false, ...(await measure(urls[src]!)) });
  };
  const remove = async (src: string) => {
    if (!window.confirm(t("library.deleteConfirm", { name: src.split("/").pop()! }))) return;
    setError(null);
    await editor.deletePhoto(`public${src}`).catch((reason: unknown) => setError(reason instanceof RequestError ? reason : new RequestError("unknown", "")));
  };

  return (
    <Dialog title={t("photo.library")} onClose={onClose} wide>
      <label className={styles.field}>
        {t("library.search")}
        <input type="search" value={search} onChange={(event) => setSearch(event.currentTarget.value)} />
      </label>
      <ErrorNote error={error} />
      {shown.length === 0 ? <p>{t("library.empty")}</p> : null}
      <ul className={styles.photos}>
        {shown.map((src) => {
          const file = src.split("/").pop()!;
          const users = [...new Set(places.filter((place) => place.src === src).map(({ path }) => name(path, filesOf(state))))];
          // eslint-disable-next-line @next/next/no-img-element -- the editor's own thumbnail
          const picture = <img src={urls[src]} alt="" loading="lazy" />;
          return (
            <li key={src}>
              {onUse ? (
                <button type="button" className={styles.pick} aria-label={t("library.use", { name: file })} onClick={() => void choose(src)}>
                  {picture}
                </button>
              ) : (
                picture
              )}
              <span className={styles.grow}>{file}</span>
              {users.length > 0 ? (
                <span className={styles.note}>{t("library.usedIn", { places: users.join(", ") })}</span>
              ) : (
                <div className={styles.row}>
                  <span className={styles.tag}>{t("library.unused")}</span>
                  <button type="button" aria-label={t("library.delete", { name: file })} onClick={() => void remove(src)}>
                    {t("delete")}
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </Dialog>
  );
}
