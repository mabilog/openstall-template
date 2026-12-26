"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { t, type ClientStore } from "@/builder/store/text";
import styles from "./styles.module.css";

const LESS_MOTION = "(prefers-reduced-motion: reduce)";
function onMotion(listener: () => void) {
  const query = matchMedia(LESS_MOTION);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}

/** The slides stand in a row that scrolls, so a finger can swipe them, also without JavaScript. `seconds` is 0 when they never move by themselves. */
export function Slides({ store, seconds, marks, children }: { store: ClientStore; seconds: number; marks: "dots" | "numbers"; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const settle = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [index, setIndex] = useState(0);
  const [count, setCount] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [said, setSaid] = useState("");
  const wantsStill = useSyncExternalStore(onMotion, () => matchMedia(LESS_MOTION).matches, () => true);
  const moves = seconds > 0 && !wantsStill && count > 1;

  const go = (by: (now: number) => number) => {
    const { scrollLeft, clientWidth } = row.current!;
    const to = (by(Math.round(scrollLeft / Math.max(1, clientWidth))) + count) % count;
    row.current!.scrollTo({ left: to * clientWidth });
    setIndex(to);
    return to;
  };
  const show = (by: (now: number) => number) => setSaid(t(store, "media.slide", { number: go(by) + 1, count }));

  useEffect(() => {
    // Not those hidden on this device. The editor adds and takes away slides.
    const own = row.current!;
    const read = () => setCount([...own.querySelectorAll('[data-block="slide"]')].filter((slide) => slide.getClientRects().length > 0).length);
    const resized = new ResizeObserver(read);
    const changed = new MutationObserver(read);
    resized.observe(own);
    changed.observe(own, { childList: true, subtree: true });
    return () => {
      resized.disconnect();
      changed.disconnect();
      clearTimeout(settle.current);
    };
  }, []);

  useEffect(() => {
    if (!moves || isPaused) return;
    // Nothing moves away from someone who is reading it or is on its link.
    const timer = setInterval(() => {
      const { scrollLeft, clientWidth } = row.current!;
      if (box.current!.matches(":hover, :focus-within")) return;
      row.current!.scrollTo({ left: ((Math.round(scrollLeft / Math.max(1, clientWidth)) + 1) % count) * clientWidth });
    }, seconds * 1000);
    return () => clearInterval(timer);
  }, [moves, isPaused, seconds, count]);

  const arrow = (step: -1 | 1) => <button type="button" className={styles.arrow} data-step={step} aria-label={t(store, step < 0 ? "media.previous" : "media.next")} onClick={() => show((now) => now + step)} />;
  return (
    <div ref={box}>
      <div
        ref={row}
        className={styles.row}
        role="group"
        aria-label={t(store, "media.slides")}
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget || count < 2 || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return;
          event.preventDefault();
          show((now) => now + (event.key === "ArrowLeft" ? -1 : 1));
        }}
        onScroll={({ currentTarget }) => {
          clearTimeout(settle.current);
          settle.current = setTimeout(() => setIndex(Math.round(currentTarget.scrollLeft / Math.max(1, currentTarget.clientWidth))), 120);
        }}
      >
        {children}
      </div>
      <div className={styles.controls} data-part="controls">
        {count > 1 ? (
          <>
            {arrow(-1)}
            <div className={styles.marks} data-marks={marks}>
              {Array.from({ length: count }, (_, at) => (
                <button key={at} type="button" aria-label={t(store, "media.slide", { number: at + 1, count })} aria-current={at === index || undefined} onClick={() => show(() => at)}>
                  {marks === "numbers" ? at + 1 : null}
                </button>
              ))}
            </div>
            {arrow(1)}
            {moves ? (
              <button type="button" className={styles.arrow} aria-label={t(store, isPaused ? "media.play" : "media.pause")} onClick={() => setIsPaused(!isPaused)}>
                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
                  <path d={isPaused ? "M7 4v16l13-8z" : "M6 4h4v16H6zM14 4h4v16h-4z"} />
                </svg>
              </button>
            ) : null}
          </>
        ) : null}
      </div>
      <p role="status" className="visually-hidden">
        {said}
      </p>
    </div>
  );
}
