"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { REVIEWS } from "@/builder/content/reviews";
import type { Localized, Review } from "@/builder/content/schemas";
import { photoName } from "../photo";
import { ask, RequestError } from "./api";
import { changeReviews } from "./shop";
import { editor, filesOf, useEditorState } from "./store";

type Listed = { id: string; createdAt: string };
type Answer = { isOpen: boolean; waiting: Listed[] };
/** One waiting review. Its photos exist only here until it is approved. */
export type Waiting = { review: Omit<Review, "photos">; photos: Blob[] };

const asError = (error: unknown) => (error instanceof RequestError ? error : new RequestError("unknown", String(error)));

/** The waiting list, asked for when the editor opens and each time `isShown` becomes true. */
export function useWaiting(isShown: boolean) {
  const state = useEditorState();
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [error, setError] = useState<RequestError | null>(null);
  const load = useCallback(() => ask<Answer>("reviews").then((next) => (setAnswer(next), setError(null)), (cause) => setError(asError(cause))), []);
  const isFirst = useRef(true);
  useEffect(() => {
    // Each time counts towards the free limit of the storage, so not when the screen closes.
    if (isShown || isFirst.current) void load();
    isFirst.current = false;
  }, [load, isShown]);
  // Approved here, or by somebody else and saved. It stays in the list until it is on the live site.
  const text = filesOf(state)[REVIEWS];
  const approved = new Set(text ? (JSON.parse(text) as { reviews: Review[] }).reviews.map(({ id }) => id) : []);
  const waiting = answer?.waiting ?? [];
  const reject = async (id: string) => {
    await ask(`reviews/${id}`, { method: "DELETE" });
    setAnswer((now) => now && { ...now, waiting: now.waiting.filter((entry) => entry.id !== id) });
  };
  return { isLoaded: answer !== null, isOpen: answer?.isOpen ?? true, waiting, approved, count: waiting.filter(({ id }) => !approved.has(id)).length, error, reject };
}
export type WaitingList = ReturnType<typeof useWaiting>;

export async function readWaiting(id: string): Promise<Waiting> {
  const { review, photos } = await ask<{ review: Waiting["review"]; photos: string[] }>(`reviews/${id}`);
  return { review, photos: photos.map((photo) => new Blob([Uint8Array.from(atob(photo), (letter) => letter.charCodeAt(0))], { type: "image/webp" })) };
}

/** Puts the review in the draft with the photos the owner kept. A review with the same ID is there already, and stays as it is. */
export async function approve({ review, photos }: Waiting, altOf: (number: number) => Localized): Promise<void> {
  const refs: Review["photos"] = [];
  for (const file of photos) {
    const { width, height } = await createImageBitmap(file);
    const src = await photoName("review", file);
    if (refs.some((ref) => ref.src === src)) continue;
    editor.addPhoto({ path: `public${src}`, file });
    refs.push({ src, alt: altOf(refs.length + 1), decorative: false, width, height });
  }
  changeReviews((now) => (now.some(({ id }) => id === review.id) ? now : [...now, { ...review, photos: refs }]));
}
