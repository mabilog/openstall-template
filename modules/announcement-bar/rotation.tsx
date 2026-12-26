"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import styles from "./styles.module.css";

const TEXT = '[data-block="text"]';

/**
 * Shows one text at a time. The others keep their place, so the bar never changes height.
 * Without JavaScript, or for someone who asks for less motion, all of them stay in sight.
 */
export function Rotation({ item, seconds, pause, play, children }: { item: string; seconds: number; pause: string; play: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState<string | null>(null);
  const [count, setCount] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    const own = box.current!;
    const step = (by: 0 | 1) => {
      // Not those hidden on this device.
      const ids = [...own.querySelectorAll<HTMLElement>(TEXT)].filter((text) => text.getClientRects().length > 0).map((text) => text.dataset.item!);
      setCount(ids.length);
      setShown((now) => ids[(Math.max(ids.indexOf(now ?? ""), 0) + by) % ids.length] ?? null);
    };
    // Also tells once at the start.
    const resized = new ResizeObserver(() => step(0));
    resized.observe(own);
    // Nothing moves away from someone who is reading it or is on its link.
    const timer = isPaused ? undefined : setInterval(() => own.matches(":hover, :focus-within") || step(1), seconds * 1000);
    return () => {
      resized.disconnect();
      clearInterval(timer);
    };
  }, [isPaused, seconds]);

  const others = shown ? `:not([data-item="${shown}"])` : `:not(:nth-child(1 of ${TEXT}))`;
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: `@media (scripting: enabled) and (prefers-reduced-motion: no-preference) { [data-item="${item}"] ${TEXT}${others} { visibility: hidden; } }` }} />
      <div ref={box} className={styles.rotation}>
        {children}
      </div>
      {count > 1 ? (
        <button type="button" className={styles.pause} data-part="pause" aria-label={isPaused ? play : pause} onClick={() => setIsPaused(!isPaused)}>
          <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
            <path d={isPaused ? "M7 4v16l13-8z" : "M6 4h4v16H6zM14 4h4v16h-4z"} />
          </svg>
        </button>
      ) : null}
    </>
  );
}
