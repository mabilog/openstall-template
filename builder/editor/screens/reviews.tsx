"use client";

import { useState } from "react";
import { imageUrl, localize } from "@/builder/store/store-data";
import { useEditorContext } from "../editor-context";
import { useDateText, useEditorText } from "../messages/use-editor-text";
import { changeReviews } from "../state/shop";
import type { WaitingList } from "../state/waiting";
import { Dialog } from "./dialog";
import styles from "./screens.module.css";
import shop from "./shop.module.css";
import { WaitingReviews } from "./waiting-reviews";

/** Every review that is in the store, of deleted products too, so that anything can be taken away. */
export function ReviewsScreen({ waiting, onClose }: { waiting: WaitingList; onClose: () => void }) {
  const t = useEditorText();
  const dateText = useDateText();
  const { content, store } = useEditorContext();
  const [tab, setTab] = useState<"store" | "waiting">(waiting.count > 0 ? "waiting" : "store");
  const [product, setProduct] = useState("");
  const [stars, setStars] = useState("");
  const { reviews, products } = content;
  const nameOf = (id: string) => {
    const known = products.find((entry) => entry.id === id);
    return known ? localize(store, known.name) || t("untitled") : t("reviews.gone");
  };
  const reviewed = [...new Set(reviews.map(({ productId }) => productId))];
  const shown = reviews
    .filter(({ productId, rating }) => (!product || productId === product) && (!stars || rating === Number(stars)))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <Dialog title={t("reviews")} onClose={onClose} wide>
      <div className={`${styles.row} ${shop.which}`} role="group" aria-label={t("reviews.which")}>
        <button type="button" aria-pressed={tab === "store"} onClick={() => setTab("store")}>
          {t("reviews.inStore")}
        </button>
        <button type="button" aria-pressed={tab === "waiting"} onClick={() => setTab("waiting")}>
          {t("waiting.tab", { count: waiting.count })}
        </button>
      </div>
      {tab === "waiting" ? (
        <WaitingReviews list={waiting} nameOf={nameOf} />
      ) : (
        <>
          <p className={styles.note}>{t("reviews.note")}</p>
          <div className={shop.head}>
            <label className={styles.field}>
              {t("reviews.ofProduct")}
              <select value={product} onChange={(event) => setProduct(event.currentTarget.value)}>
                <option value="">{t("reviews.every")}</option>
                {reviewed.map((id) => (
                  <option key={id} value={id}>
                    {nameOf(id)}
                  </option>
                ))}
              </select>
            </label>
            <label className={styles.field}>
              {t("reviews.withStars")}
              <select value={stars} onChange={(event) => setStars(event.currentTarget.value)}>
                <option value="">{t("reviews.every")}</option>
                {[5, 4, 3, 2, 1].map((count) => (
                  <option key={count} value={count}>
                    {count}
                  </option>
                ))}
              </select>
            </label>
            <p role="status">{t("reviews.shown", { count: shown.length })}</p>
          </div>
          {reviews.length === 0 ? <p>{t("reviews.none")}</p> : null}
          <ul className={styles.list}>
            {shown.map(({ id, productId, rating, name, createdAt, language, text, photos }) => (
              <li key={id} className={shop.review}>
                <div className={styles.grow}>
                  <p>
                    <strong>{name}</strong> · {t("reviews.stars", { stars: rating })}
                  </p>
                  <p className={styles.note}>
                    {t("reviews.about", { product: nameOf(productId), date: dateText(createdAt, { dateStyle: "medium", timeZone: "UTC" }) })}
                  </p>
                  <p lang={language} className={shop.reviewText}>
                    {text}
                  </p>
                  {photos.length > 0 ? (
                    <div className={styles.row}>
                      {photos.map((photo, index) => (
                        <span key={photo.src} className={styles.row}>
                          {/* eslint-disable-next-line @next/next/no-img-element -- the editor's own thumbnail */}
                          <img className={shop.thumb} src={imageUrl(store, photo)} alt="" />
                          <button
                            type="button"
                            aria-label={t("reviews.deletePhoto", { number: index + 1, name })}
                            onClick={() => {
                              if (!window.confirm(t("reviews.deletePhotoConfirm", { name }))) return;
                              changeReviews((now) => now.map((review) => (review.id === id ? { ...review, photos: review.photos.filter(({ src }) => src !== photo.src) } : review)));
                            }}
                          >
                            {t("delete")}
                          </button>
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
                <button type="button" aria-label={t("reviews.deleteLabel", { name })} onClick={() => window.confirm(t("reviews.deleteConfirm", { name })) && changeReviews((now) => now.filter((review) => review.id !== id))}>
                  {t("delete")}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </Dialog>
  );
}
