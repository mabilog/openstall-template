import MiniSearch from "minisearch";
import { cleanQuery, foldWord, wordsOf } from "./words";

/** One thing that can be found: "product:ginger-snap", with its text in one language. */
export type SearchDocument = { id: string; name: string } & Partial<Record<(typeof FIELDS)[number], string>>;
/** `words` are those of the texts that made it match, for marking. */
export type Found = { id: string; words: string[] };
export type Search = (query: string) => Found[];

/** The most important first. */
const FIELDS = ["name", "badge", "sku", "options", "summary", "details", "text"] as const;
const boost = { name: 10, badge: 6, sku: 5, options: 4, summary: 3, details: 2, text: 1 };

/** Loaded only when somebody searches. */
export function makeSearch(documents: SearchDocument[]): Search {
  const index = new MiniSearch<SearchDocument>({
    fields: [...FIELDS],
    tokenize: wordsOf,
    processTerm: foldWord,
    // One wrong letter is allowed in words long enough for it to be a mistake. A single letter is the start of a word only on its own, not among other words.
    searchOptions: { boost, prefix: (word, _, all) => word.length > 1 || all.length === 1, fuzzy: (word) => (word.length >= 5 ? 1 : false) },
  });
  index.addAll(documents);
  // Those with more of the typed words first, and then the best match. The sort keeps the order of equals.
  return (query) =>
    index
      .search(cleanQuery(query))
      .sort((a, b) => b.queryTerms.length - a.queryTerms.length || b.score - a.score)
      .map(({ id, terms }) => ({ id: id as string, words: terms }));
}
