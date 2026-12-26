import { expect, test } from "vitest";
import type { StatusAnswer } from "./api";
import { isSettled, liveState, nextDelay } from "./site-status";

const now = Date.parse("2026-12-23T12:00:00Z");
const live = (change: Partial<NonNullable<StatusAnswer["live"]>> = {}) => ({ revision: "a", changed: [], build: "done" as const, running: true, publishedAt: "2026-12-23T11:59:00Z", ...change });

test.each([
  ["up-to-date", live(), false],
  ["live", live(), true],
  ["not-published", live({ changed: ["content/site.json"] }), false],
  ["publishing", live({ running: false, build: "building" }), true],
  ["publishing", live({ running: false, build: "unknown" }), true],
  ["failed", live({ running: false, build: "failed" }), true],
  ["slow", live({ running: false, build: "unknown", publishedAt: "2026-12-23T11:49:00Z" }), true],
  ["publishing", live({ running: null, build: "building" }), false],
  ["up-to-date", live({ running: null, build: "unknown" }), false],
] as const)("the live site is %s", (expected, answer, justPublished) => {
  expect(liveState({ ...answer, changed: [...answer.changed] }, now, justPublished)).toBe(expected);
});

test("asking slows down after a minute and stops when nothing is pending", () => {
  expect([0, 59_000, 60_000].map(nextDelay)).toEqual([5_000, 5_000, 15_000]);
  const saved = (build: "building" | "done") => ({ revision: "b", build });
  expect(isSettled({ saved: saved("done"), live: live() })).toBe(true);
  expect(isSettled({ saved: saved("building"), live: live() })).toBe(false);
  expect(isSettled({ saved: saved("done"), live: live({ running: false }) })).toBe(false);
  expect(isSettled({ saved: saved("done"), live: null })).toBe(true);
});
