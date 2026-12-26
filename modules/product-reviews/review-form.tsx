"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { PhotoError } from "@/builder/store/photo-canvas";
import { LONGEST_NAME, LONGEST_TEXT, MOST_PHOTOS, SHORTEST_TEXT, TRAP_FIELD } from "@/builder/store/review-form";
import { sendReview, shrinkPhoto } from "@/builder/store/send-review";
import { Star } from "@/builder/store/stars";
import { t, type ClientStore } from "@/builder/store/text";
import styles from "./styles.module.css";

type Props = { store: ClientStore; productId: string; isPreview: boolean };
type Field = "rating" | "name" | "text";
type Photo = { url: string; blob: Blob };
type Answer = null | "sending" | "sent" | "preview" | "full" | "closed" | "failed";

/** Behind a button. What was typed stays until the review has arrived. */
export function ReviewForm({ store, productId, isPreview }: Props) {
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const files = useRef<HTMLInputElement>(null);
  const thanks = useRef<HTMLParagraphElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [trap, setTrap] = useState("");
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [photoProblems, setPhotoProblems] = useState<string[]>([]);
  const [isShrinking, setIsShrinking] = useState(false);
  const [isChecked, setIsChecked] = useState(false);
  const [answer, setAnswer] = useState<Answer>(null);

  const length = text.trim().length;
  const problems: Record<Field, string | null> = {
    rating: rating ? null : t(store, "reviews.ratingMissing"),
    name: name.trim() ? null : t(store, "reviews.nameMissing"),
    text: length < SHORTEST_TEXT ? t(store, "reviews.textShort", { count: SHORTEST_TEXT }) : length > LONGEST_TEXT ? t(store, "reviews.textLong", { count: LONGEST_TEXT }) : null,
  };
  const problem = (field: Field) => (isChecked ? problems[field] : null);
  const about = (field: Field, ...more: string[]) => [...(problem(field) ? [`${id}-${field}-problem`] : []), ...more.map((part) => `${id}-${part}`)].join(" ") || undefined;
  const problemText = (field: Field) =>
    problem(field) ? (
      <p id={`${id}-${field}-problem`} className={styles.problem}>
        {problem(field)}
      </p>
    ) : null;

  const addPhotos = async (chosen: File[]) => {
    setIsShrinking(true);
    const room = MOST_PHOTOS - photos.length;
    const wrong = chosen.length > room ? [t(store, "reviews.photosMost", { count: MOST_PHOTOS })] : [];
    for (const file of chosen.slice(0, room)) {
      try {
        const blob = await shrinkPhoto(file);
        setPhotos((now) => [...now, { blob, url: URL.createObjectURL(blob) }]);
      } catch (error) {
        const isTooLarge = error instanceof PhotoError && error.reason === "size";
        wrong.push(t(store, isTooLarge ? "reviews.photoLarge" : "reviews.photoWrong", { name: file.name }));
      }
    }
    setPhotoProblems(wrong);
    setIsShrinking(false);
  };

  const send = async (event: FormEvent) => {
    event.preventDefault();
    if (answer === "sending" || isShrinking) return;
    flushSync(() => setIsChecked(true));
    const wrong = (["rating", "name", "text"] as const).find((field) => problems[field]);
    if (wrong) return form.current?.querySelector<HTMLElement>(`[name="${wrong}"]`)?.focus();
    if (isPreview) return setAnswer("preview");
    setAnswer("sending");
    const failed = await sendReview({ productId, language: store.locale, rating, name, text, trap, photos: photos.map(({ blob }) => blob) });
    if (failed) return setAnswer(failed);
    photos.forEach(({ url }) => URL.revokeObjectURL(url));
    flushSync(() => setAnswer("sent"));
    thanks.current?.focus();
  };

  if (answer === "sent") {
    return (
      <p ref={thanks} tabIndex={-1} className={styles.thanks}>
        {t(store, "reviews.thanks")}
      </p>
    );
  }
  return (
    <div className={styles.write}>
      <button type="button" className={styles.more} data-part="button" aria-expanded={isOpen} aria-controls={`${id}-form`} onClick={() => setIsOpen(!isOpen)}>
        {t(store, "reviews.write")}
      </button>
      <form ref={form} id={`${id}-form`} className={styles.form} noValidate hidden={!isOpen} onSubmit={(event) => void send(event)}>
        <fieldset role="radiogroup" aria-required="true" aria-invalid={Boolean(problem("rating"))} aria-describedby={about("rating")}>
          <legend>{t(store, "reviews.rating")}</legend>
          <div className={styles.choose}>
            {[1, 2, 3, 4, 5].map((stars) => (
              <label key={stars}>
                <input type="radio" name="rating" value={stars} checked={rating === stars} onChange={() => setRating(stars)} />
                <Star isFilled={stars <= rating} />
                <span className="visually-hidden">{t(store, "reviews.stars", { rating: stars })}</span>
              </label>
            ))}
          </div>
          {problemText("rating")}
        </fieldset>
        <div className={styles.field}>
          <label htmlFor={`${id}-name`}>{t(store, "reviews.name")}</label>
          <input id={`${id}-name`} name="name" type="text" required maxLength={LONGEST_NAME} autoComplete="nickname" value={name} aria-invalid={Boolean(problem("name"))} aria-describedby={about("name")} onChange={(event) => setName(event.currentTarget.value)} />
          {problemText("name")}
        </div>
        <div className={styles.field}>
          <label htmlFor={`${id}-text`}>{t(store, "reviews.text")}</label>
          <textarea id={`${id}-text`} name="text" required rows={6} value={text} aria-invalid={Boolean(problem("text"))} aria-describedby={about("text", "counter")} onChange={(event) => setText(event.currentTarget.value)} />
          <p id={`${id}-counter`} className={styles.hint}>
            {t(store, "reviews.counter", { count: length, most: LONGEST_TEXT })}
          </p>
          {problemText("text")}
        </div>
        <div className={styles.field}>
          <label htmlFor={`${id}-photos`}>{t(store, "reviews.photos")}</label>
          <input
            ref={files}
            id={`${id}-photos`}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            aria-describedby={`${id}-hint`}
            onChange={(event) => {
              const chosen = [...(event.currentTarget.files ?? [])];
              // So the same photo can be chosen again after it was removed.
              event.currentTarget.value = "";
              void addPhotos(chosen);
            }}
          />
          <p id={`${id}-hint`} className={styles.hint}>
            {t(store, "reviews.photosHint", { count: MOST_PHOTOS })}
          </p>
          <div role="alert" className={photoProblems.length > 0 ? styles.problem : undefined}>
            {photoProblems.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
          {photos.length > 0 ? (
            <ul className={styles.chosen}>
              {photos.map(({ url }, index) => (
                <li key={url}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- a photo that is only in this browser */}
                  <img src={url} alt={t(store, "reviews.chosenPhoto", { number: index + 1 })} />
                  <button
                    type="button"
                    aria-label={t(store, "reviews.removePhoto", { number: index + 1 })}
                    onClick={() => {
                      URL.revokeObjectURL(url);
                      setPhotos((now) => now.filter((photo) => photo.url !== url));
                      setPhotoProblems([]);
                      files.current?.focus();
                    }}
                  >
                    {t(store, "reviews.remove")}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        {/* For programs that fill in every box. People never meet it. */}
        <div className="visually-hidden" aria-hidden="true">
          <input name={TRAP_FIELD} type="text" tabIndex={-1} autoComplete="off" value={trap} onChange={(event) => setTrap(event.currentTarget.value)} />
        </div>
        <p>{t(store, "reviews.notice")}</p>
        <button type="submit" className={styles.send} data-part="button" aria-disabled={answer === "sending" || isShrinking}>
          {t(store, "reviews.send")}
        </button>
        <p role="status">{answer === "sending" ? t(store, "reviews.sending") : isShrinking ? t(store, "reviews.shrinking") : answer === "preview" ? t(store, "reviews.previewOnly") : ""}</p>
        <div role="alert" className={answer === "full" || answer === "closed" || answer === "failed" ? styles.problem : undefined}>
          {answer === "full" || answer === "closed" || answer === "failed" ? t(store, `reviews.${answer}`) : null}
        </div>
      </form>
    </div>
  );
}
