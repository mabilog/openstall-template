import styles from "./stars.module.css";
import { t, type ClientStore } from "./text";

/** The one way an average is written: one decimal, and none when it is whole. */
export const roundRating = (average: number): number => Math.round(average * 10) / 10;
export const formatRating = (average: number, locale: ClientStore["locale"]): string => String(roundRating(average)).replace(".", locale === "fr" ? "," : ".");

const STAR = "M10 1.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L1.6 7.7l5.8-.8z";
const row = (isFilled: boolean) =>
  [0, 1, 2, 3, 4].map((index) => <path key={index} d={STAR} transform={`translate(${index * 20} 0)`} fill={isFilled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />);

/** One star of a row to choose from. */
export const Star = ({ isFilled }: { isFilled: boolean }) => (
  <svg viewBox="0 0 20 20" width="32" height="32" aria-hidden="true">
    <path d={STAR} fill={isFilled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
  </svg>
);

/** Filled stars over outlined ones, so it does not rest on colour. Read out once, as "4 out of 5 stars". */
export function Stars({ store, rating }: { store: ClientStore; rating: number }) {
  return (
    <span className={styles.stars} role="img" aria-label={t(store, "reviews.stars", { rating: formatRating(rating, store.locale) })}>
      <svg viewBox="0 0 100 20" aria-hidden="true">
        {row(false)}
      </svg>
      <svg viewBox="0 0 100 20" aria-hidden="true" style={{ clipPath: `inset(0 ${100 - rating * 20}% 0 0)` }}>
        {row(true)}
      </svg>
    </span>
  );
}
