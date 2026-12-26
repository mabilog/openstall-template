"use client";

import { useEffect, useState } from "react";
import { ask, type StatusAnswer } from "./api";

export type LiveState = "up-to-date" | "not-published" | "publishing" | "live" | "failed" | "slow";
const TEN_MINUTES = 10 * 60 * 1000;

/** Where the live site stands. `justPublished` keeps "Live" on screen after a publish finishes. */
export function liveState(live: NonNullable<StatusAnswer["live"]>, now: number, justPublished: boolean): LiveState {
  // Off the live site we cannot ask which commit it runs, so go by the deployment alone.
  const isRunning = live.running ?? live.build !== "building";
  if (!isRunning) {
    if (live.build === "failed") return "failed";
    const age = live.publishedAt ? now - Date.parse(live.publishedAt) : 0;
    return age > TEN_MINUTES ? "slow" : "publishing";
  }
  if (live.running === null && live.build === "failed") return "failed";
  if (live.changed.length > 0) return "not-published";
  return justPublished ? "live" : "up-to-date";
}

/** Nothing more will change by itself. */
export const isSettled = ({ saved, live }: StatusAnswer) =>
  !live || (saved.build !== "building" && (live.running ?? live.build !== "building") !== false) || live.build === "failed";

/** Every 5 seconds for a minute, then every 15. */
export const nextDelay = (elapsed: number) => (elapsed < 60_000 ? 5_000 : 15_000);

/** Asks for the status until it settles. Starts again when `key` changes, and pauses while the tab is hidden. */
export function useSiteStatus(key: string): StatusAnswer | null {
  const [answer, setAnswer] = useState<StatusAnswer | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let isStopped = false;
    const start = Date.now();
    const poll = async () => {
      clearTimeout(timer);
      if (document.hidden || isStopped) return;
      const next = await ask<StatusAnswer>("status").catch(() => null);
      if (isStopped) return;
      if (next) setAnswer(next);
      // A deployment can take a few seconds to be reported, so look for at least 20 seconds.
      const elapsed = Date.now() - start;
      if (!next || !isSettled(next) || (next.live && elapsed < 20_000)) timer = setTimeout(poll, nextDelay(elapsed));
    };
    void poll();
    document.addEventListener("visibilitychange", poll);
    return () => {
      isStopped = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", poll);
    };
  }, [key]);
  return answer;
}
