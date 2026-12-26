"use client";

import { useEffect, useState } from "react";
import type { Search, SearchDocument } from "./engine";

/** Where the texts come from: a file made by the build, or in the editor the draft. */
export type SearchSource = { url: string; documents?: () => SearchDocument[] };

const loaded = new Map<string, Promise<Search>>();

function load({ url, documents }: SearchSource): Promise<Search> {
  const engine = import("./engine");
  if (documents) return engine.then(({ makeSearch }) => makeSearch(documents()));
  const known = loaded.get(url);
  if (known) return known;
  const texts = fetch(url).then((response) => {
    if (!response.ok) throw new Error(`${url} answered ${response.status}`);
    return response.json() as Promise<SearchDocument[]>;
  });
  const search = Promise.all([engine, texts]).then(([{ makeSearch }, documents]) => makeSearch(documents));
  loaded.set(url, search);
  // Another try starts again.
  search.catch(() => loaded.delete(url));
  return search;
}

/** Loads the library and the texts once `isWanted`. null until then. */
export function useSearch({ url, documents }: SearchSource, isWanted: boolean): { search: Search | null; hasFailed: boolean; retry: () => void } {
  const [answer, setAnswer] = useState<{ search: Search } | "failed" | null>(null);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    if (!isWanted) return;
    let isOver = false;
    load({ url, documents }).then(
      (search) => !isOver && setAnswer({ search }),
      () => !isOver && setAnswer("failed"),
    );
    return () => {
      isOver = true;
    };
  }, [url, documents, isWanted, tries]);
  return {
    search: answer !== null && answer !== "failed" ? answer.search : null,
    hasFailed: answer === "failed",
    retry: () => {
      setAnswer(null);
      setTries((now) => now + 1);
    },
  };
}
