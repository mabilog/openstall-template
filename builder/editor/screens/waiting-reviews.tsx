"use client";

import { useEffect, useMemo, useState } from "react";
import { storeText } from "@/builder/store/store-data";
import { t as storeWords } from "@/builder/store/text";
import { LANGUAGES, type Content } from "@/builder/content/schemas";
import { useEditorContext } from "../editor-context";
import { errorText, useDateText, useEditorText } from "../messages/use-editor-text";
import { RequestError } from "../state/api";
import { approve, readWaiting, type Waiting, type WaitingList } from "../state/waiting";
import styles from "./screens.module.css";
import shop from "./shop.module.css";

const AT_ONCE = 10;
const codeOf = (error: unknown) => (error instanceof RequestError ? error.code : "unknown");

/** What nobody has approved yet. The words cannot be changed here, only accepted or refused. */
export function WaitingReviews({ list, nameOf }: { list: WaitingList; nameOf: (productId: string) => string }) {
  const t = useEditorText();
  const { content } = useEditorContext();
  const [most, setMost] = useState(AT_ONCE);
  const { waiting, error, isLoaded, isOpen } = list;
  return (
    <>
      <p className={styles.note}>{t("waiting.note")}</p>
      {error ? <p role="alert">{errorText(t, error.code)}</p> : null}
      {!isOpen ? <p>{t("waiting.closed")}</p> : isLoaded && waiting.length === 0 ? <p>{t("waiting.none")}</p> : null}
      <ul className={styles.list}>
        {waiting.slice(0, most).map(({ id }) => (
          <WaitingReview key={id} id={id} isApproved={list.approved.has(id)} content={content} nameOf={nameOf} onReject={() => list.reject(id)} />
        ))}
      </ul>
      {waiting.length > most ? (
        <button type="button" onClick={() => setMost(most + AT_ONCE)}>
          {t("waiting.more")}
        </button>
      ) : null}
    </>
  );
}

type Props = { id: string; isApproved: boolean; content: Content; nameOf: (productId: string) => string; onReject: () => Promise<void> };

function WaitingReview({ id, isApproved, content, nameOf, onReject }: Props) {
  const t = useEditorText();
  const dateText = useDateText();
  const [found, setFound] = useState<Waiting | null>(null);
  const [leftOut, setLeftOut] = useState<number[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  useEffect(() => {
    let isGone = false;
    readWaiting(id).then((next) => !isGone && setFound(next), (cause) => !isGone && setError(codeOf(cause)));
    return () => void (isGone = true);
  }, [id]);
  const urls = useMemo(() => found?.photos.map((photo) => URL.createObjectURL(photo)) ?? [], [found]);
  useEffect(() => () => urls.forEach((url) => URL.revokeObjectURL(url)), [urls]);

  const run = async (work: () => Promise<void>) => {
    setIsBusy(true);
    setError(null);
    await work().catch((cause) => setError(codeOf(cause)));
    setIsBusy(false);
  };
  if (!found) return <li>{error ? <p role="alert">{errorText(t, error)}</p> : <p>{t("waiting.loading")}</p>}</li>;
  const { review, photos } = found;
  const { name } = review;
  const altOf = (number: number) => Object.fromEntries(LANGUAGES.map((language) => [language, storeWords({ text: storeText(content, language) }, "reviews.photo", { number, name })]));
  return (
    <li className={shop.review}>
      <div className={styles.grow}>
        <p>
          <strong>{name}</strong> · {t("reviews.stars", { stars: review.rating })}
        </p>
        <p className={styles.note}>{t("reviews.about", { product: nameOf(review.productId), date: dateText(review.createdAt, { dateStyle: "medium", timeZone: "UTC" }) })}</p>
        <p lang={review.language} className={shop.reviewText}>
          {review.text}
        </p>
        <div className={styles.row}>
          {urls.map((url, index) => (
            <label key={url} className={shop.photoChoice}>
              {/* eslint-disable-next-line @next/next/no-img-element -- not in the store yet */}
              <img className={shop.waitingPhoto} src={url} alt={t("waiting.photo", { number: index + 1, name })} />
              {isApproved ? null : (
                <>
                  <input type="checkbox" checked={!leftOut.includes(index)} onChange={() => setLeftOut(leftOut.includes(index) ? leftOut.filter((entry) => entry !== index) : [...leftOut, index])} />
                  {t("waiting.usePhoto")}
                </>
              )}
            </label>
          ))}
        </div>
        {error ? <p role="alert">{errorText(t, error)}</p> : null}
        <p role="status">{isApproved ? t("waiting.approved") : ""}</p>
      </div>
      {isApproved ? null : (
        <div className={styles.row}>
          <button type="button" disabled={isBusy} aria-label={t("waiting.approveLabel", { name })} onClick={() => void run(() => approve({ review, photos: photos.filter((_, index) => !leftOut.includes(index)) }, altOf))}>
            {t("waiting.approve")}
          </button>
          <button type="button" disabled={isBusy} aria-label={t("waiting.rejectLabel", { name })} onClick={() => window.confirm(t("waiting.rejectConfirm", { name })) && void run(onReject)}>
            {t("waiting.reject")}
          </button>
        </div>
      )}
    </li>
  );
}
